package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.GradingDTOs.*;
import stud.app.DataTransmissionObjects.StudentDTO;
import stud.app.Entities.*;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.*;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.*;

/**
 * Pure Java Grading System implementing SRS Section III.18 formulas
 * generalized for configurable weighted semesters, exams, sub-exams,
 * and integrated activities.
 *
 * Mathematical guarantees:
 * - Every sub-exam total, exam total (ET), integrated activities total (IAT),
 *   semester GPA, and yearly GPA is strictly clamped to [0, 20.00] (or examMaxScore).
 * - Weight slider groups are capped so each group sum does not exceed 100%.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class GradingService {

    private static final MathContext MC = MathContext.DECIMAL128;
    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal TWENTY = new BigDecimal("20.00");

    private final GradingConfigRepo configRepo;
    private final ClassEntityRepo classRepo;
    private final SemesterRepo semesterRepo;
    private final StudentRepo studentRepo;
    private final ExamRepo examRepo;
    private final SubExamRepo subExamRepo;
    private final ActivityRepo activityRepo;
    private final GradeRepo gradeRepo;

    @Transactional(readOnly = true)
    public GradingConfig getActiveConfig() {
        return configRepo.findByConfigKey(GradingConfig.DEFAULT_KEY)
            .orElseGet(() -> GradingConfig.builder().configKey(GradingConfig.DEFAULT_KEY).build());
    }

    public GradingConfig updateConfig(GradingConfig incoming) {
        validatePositive(incoming.getActivityMaxScore(), "activityMaxScore");
        validatePositive(incoming.getExamMaxScore(), "examMaxScore");
        validateNonNegative(incoming.getActivityWeight(), "activityWeight");
        validateNonNegative(incoming.getExamWeightPercent(), "examWeightPercent");
        validateNonNegative(incoming.getOfficialExamWeight(), "officialExamWeight");
        validateNonNegative(incoming.getIntegratedExamWeight(), "integratedExamWeight");

        if (incoming.getActivityWeight().add(incoming.getExamWeightPercent()).compareTo(HUNDRED) > 0) {
            throw new BadRequestException("Activities weight + Exams weight cannot exceed 100%.");
        }

        GradingConfig config = configRepo.findByConfigKey(GradingConfig.DEFAULT_KEY)
            .orElseGet(() -> GradingConfig.builder().configKey(GradingConfig.DEFAULT_KEY).build());
        config.setActivityWeight(scale(incoming.getActivityWeight()));
        config.setExamWeightPercent(scale(incoming.getExamWeightPercent()));
        config.setActivityMaxScore(scale(incoming.getActivityMaxScore()));
        config.setExamMaxScore(clamp(incoming.getExamMaxScore(), BigDecimal.ONE, TWENTY));
        config.setOfficialExamWeight(scale(incoming.getOfficialExamWeight()));
        config.setIntegratedExamWeight(scale(incoming.getIntegratedExamWeight()));
        config.setPassingGrade(clamp(incoming.getPassingGrade(), ZERO, TWENTY));
        return configRepo.save(config);
    }

    /**
     * Backward-compatible Exam Total calculation from OE and IE scores.
     */
    public BigDecimal calculateExamTotal(BigDecimal officialExam, BigDecimal integratedExam, GradingConfig config) {
        BigDecimal oe = officialExam != null ? officialExam : ZERO;
        BigDecimal ie = integratedExam != null ? integratedExam : ZERO;
        BigDecimal raw = oe.multiply(config.getOfficialExamWeight(), MC)
            .add(ie.multiply(config.getIntegratedExamWeight(), MC), MC);
        return clamp(raw, ZERO, capMax(config));
    }

    /**
     * Weighted Exam Total across configurable sub-exams (each weight in 0..100, sum <= 100).
     * Each sub-exam score is scaled to 20 based on its maxScore before applying its weight.
     */
    public BigDecimal calculateWeightedExamTotal(
        List<SubExam> subExams,
        Map<Long, BigDecimal> scoreBySubExamId,
        BigDecimal cap
    ) {
        if (subExams == null || subExams.isEmpty()) {
            return ZERO;
        }
        BigDecimal total = BigDecimal.ZERO;
        for (SubExam sub : subExams) {
            BigDecimal raw = scoreBySubExamId.get(sub.getId());
            if (raw == null) {
                continue;
            }
            BigDecimal maxSub = positiveOr(sub.getMaxScore(), TWENTY);
            BigDecimal scaledTo20 = clamp(raw, ZERO, maxSub)
                .divide(maxSub, MC)
                .multiply(cap, MC);
            BigDecimal weightFactor = nonNegativeOr(sub.getWeight(), ZERO).divide(HUNDRED, MC);
            total = total.add(scaledTo20.multiply(weightFactor, MC), MC);
        }
        return clamp(total, ZERO, cap);
    }

    /**
     * Direct normalized activity score (default for Participation):
     *   P = clamp(maxScore * score / classMax, 0, maxScore)
     */
    public BigDecimal calculateDirectActivityScore(BigDecimal score, BigDecimal classMax, BigDecimal maxScore) {
        if (score == null || classMax == null || classMax.compareTo(BigDecimal.ZERO) <= 0) {
            return ZERO;
        }
        BigDecimal scaled = maxScore.multiply(score, MC).divide(classMax, MC);
        return clamp(scaled, ZERO, maxScore);
    }

    /**
     * Inverse normalized activity score (default for Behavior, Absence, Notebook):
     *   B = A = N = max(maxScore - maxScore * score / classMax, 0)
     */
    public BigDecimal calculateInverseActivityScore(BigDecimal score, BigDecimal classMax, BigDecimal maxScore) {
        if (score == null || classMax == null || classMax.compareTo(BigDecimal.ZERO) <= 0) {
            return scale(maxScore);
        }
        BigDecimal penalty = maxScore.multiply(score, MC).divide(classMax, MC);
        return clamp(maxScore.subtract(penalty, MC), ZERO, maxScore);
    }

    /**
     * Calculates weighted semester GPA strictly bounded in [0, 20.00]:
     *   ExamsAggregate = sum(ET_i * examWeight_i / 100)
     *   GPA = clamp(ExamsAggregate * examsWeight/100 + IAT * activitiesWeight/100, 0, 20)
     */
    public BigDecimal calculateWeightedSemesterGpa(
        BigDecimal examsAggregate,
        BigDecimal integratedActivitiesTotal,
        BigDecimal examsWeightPercent,
        BigDecimal activitiesWeightPercent,
        BigDecimal cap
    ) {
        BigDecimal eAgg = clamp(examsAggregate, ZERO, cap);
        BigDecimal iat = clamp(integratedActivitiesTotal, ZERO, cap);
        BigDecimal eW = nonNegativeOr(examsWeightPercent, ZERO).divide(HUNDRED, MC);
        BigDecimal aW = nonNegativeOr(activitiesWeightPercent, ZERO).divide(HUNDRED, MC);
        BigDecimal raw = eAgg.multiply(eW, MC).add(iat.multiply(aW, MC), MC);
        return clamp(raw, ZERO, cap);
    }

    /**
     * Calculates weighted yearly GPA across semesters (sum of semester weights <= 100).
     */
    public BigDecimal calculateYearlyGpa(List<BigDecimal> semesterGpas, List<BigDecimal> semesterWeights, BigDecimal cap) {
        if (semesterGpas == null || semesterGpas.isEmpty()) {
            return ZERO;
        }
        BigDecimal total = BigDecimal.ZERO;
        for (int i = 0; i < semesterGpas.size(); i++) {
            BigDecimal gpa = clamp(semesterGpas.get(i), ZERO, cap);
            BigDecimal w = (semesterWeights != null && i < semesterWeights.size())
                ? nonNegativeOr(semesterWeights.get(i), ZERO)
                : BigDecimal.ZERO;
            total = total.add(gpa.multiply(w.divide(HUNDRED, MC), MC), MC);
        }
        return clamp(total, ZERO, cap);
    }

    /**
     * Backward-compatible SRS formula helper clamped strictly to [0, examMaxScore].
     */
    public BigDecimal calculateSemesterGpa(
        BigDecimal integratedActivitiesTotal,
        List<BigDecimal> examTotals,
        GradingConfig config
    ) {
        BigDecimal cap = capMax(config);
        BigDecimal iat = clamp(integratedActivitiesTotal, ZERO, cap);
        if (examTotals == null || examTotals.isEmpty()) {
            return iat;
        }
        BigDecimal examSum = examTotals.stream()
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal numerator = new BigDecimal("2").multiply(iat, MC).add(examSum, MC);
        BigDecimal denominator = BigDecimal.valueOf(examTotals.size() + 1L);
        return clamp(numerator.divide(denominator, MC), ZERO, cap);
    }

    /**
     * Computes full class statistics, rankings, top 3, and struggling 3 for a class & semester.
     */
    @Transactional(readOnly = true)
    public ClassStatisticsDTO computeClassStatistics(Long classId, Long semesterId) {
        return computeClassStatistics(classId, semesterId, null);
    }

    @Transactional(readOnly = true)
    public ClassStatisticsDTO computeClassStatistics(Long classId, Long semesterId, Long schoolYearId) {
        ClassEntity classEntity = classRepo.findById(classId)
            .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + classId));
        Semester semester = semesterRepo.findById(semesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + semesterId));
        SchoolYear classYear = classEntity.getSchoolYear();
        SchoolYear semYear = semester.getSchoolYear();
        if (schoolYearId != null) {
            if (classYear != null && !classYear.getId().equals(schoolYearId)) {
                throw new BadRequestException("Class " + classId + " does not belong to school year " + schoolYearId + ".");
            }
            if (semYear != null && !semYear.getId().equals(schoolYearId)) {
                throw new BadRequestException("Semester " + semesterId + " does not belong to school year " + schoolYearId + ".");
            }
        }
        if (classYear != null && semYear != null && !classYear.getId().equals(semYear.getId())) {
            throw new BadRequestException(
                "Class " + classEntity.getName() + " (" + classYear.getStartYear() + "/" + classYear.getEndYear()
                    + ") does not belong to the same school year as Semester " + semester.getNumber()
                    + " (" + semYear.getStartYear() + "/" + semYear.getEndYear() + ")."
            );
        }
        SchoolYear activeYear = semYear != null ? semYear : classYear;
        GradingConfig config = getActiveConfig();
        BigDecimal cap = capMax(config);

        List<Student> students = studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(classId);
        List<Exam> exams = examRepo.findBySemesterIdOrderByNumberAsc(semester.getId());
        List<Activity> activities = activityRepo.findBySemesterIdOrderByNumberAsc(semester.getId());

        Map<Long, List<SubExam>> subExamsByExam = new HashMap<>();
        List<Long> semesterAssessmentIds = new ArrayList<>();
        for (Exam exam : exams) {
            semesterAssessmentIds.add(exam.getId());
            List<SubExam> subs = subExamRepo.findByExamIdOrderByNumberAsc(exam.getId());
            subExamsByExam.put(exam.getId(), subs);
            for (SubExam sub : subs) {
                semesterAssessmentIds.add(sub.getId());
            }
        }
        for (Activity activity : activities) {
            semesterAssessmentIds.add(activity.getId());
        }

        Map<Long, Map<Long, Grade>> gradesByStudent = loadGradesByStudent(classId, semesterAssessmentIds);

        // Precompute class max per activity for SRS normalization
        Map<Long, BigDecimal> maxByActivity = new HashMap<>();
        for (Activity activity : activities) {
            BigDecimal maxVal = BigDecimal.ZERO;
            for (Student student : students) {
                Grade g = gradesByStudent.getOrDefault(student.getId(), Map.of()).get(activity.getId());
                if (g != null && !g.isAbsent() && g.getValue() != null && g.getValue().compareTo(maxVal) > 0) {
                    maxVal = g.getValue();
                }
            }
            maxByActivity.put(activity.getId(), maxVal);
        }

        BigDecimal actWeight = semester.getActivitiesWeight() != null ? semester.getActivitiesWeight() : config.getActivityWeight();
        BigDecimal examWeight = semester.getExamsWeight() != null ? semester.getExamsWeight() : config.getExamWeightPercent();

        List<StudentSemesterResultDTO> results = new ArrayList<>();
        for (Student student : students) {
            results.add(computeSingleStudentResult(
                student,
                gradesByStudent.getOrDefault(student.getId(), Map.of()),
                exams,
                subExamsByExam,
                activities,
                maxByActivity,
                examWeight,
                actWeight,
                config,
                cap
            ));
        }

        // Rank descending by GPA (dense tie-aware)
        results.sort(Comparator.comparing(StudentSemesterResultDTO::getGpa).reversed()
            .thenComparing(StudentSemesterResultDTO::getFullName));
        for (int i = 0; i < results.size(); i++) {
            if (i > 0 && results.get(i).getGpa().compareTo(results.get(i - 1).getGpa()) == 0) {
                results.get(i).setRank(results.get(i - 1).getRank());
            } else {
                results.get(i).setRank(i + 1);
            }
        }

        int total = results.size();
        int passedCount = (int) results.stream().filter(StudentSemesterResultDTO::isPassed).count();
        int failedCount = total - passedCount;
        BigDecimal avg = ZERO;
        BigDecimal highest = ZERO;
        BigDecimal lowest = ZERO;
        BigDecimal passRate = ZERO;

        if (total > 0) {
            BigDecimal sum = results.stream()
                .map(StudentSemesterResultDTO::getGpa)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            avg = scale(sum.divide(BigDecimal.valueOf(total), MC));
            highest = results.get(0).getGpa();
            lowest = results.get(total - 1).getGpa();
            passRate = scale(BigDecimal.valueOf(passedCount)
                .multiply(HUNDRED, MC)
                .divide(BigDecimal.valueOf(total), MC));
        }

        List<StudentSemesterResultDTO> topStudents = results.stream().limit(3).toList();
        List<StudentSemesterResultDTO> strugglingStudents = new ArrayList<>(results);
        Collections.reverse(strugglingStudents);
        strugglingStudents = strugglingStudents.stream().limit(3).toList();

        return ClassStatisticsDTO.builder()
            .schoolYearId(activeYear != null ? activeYear.getId() : null)
            .schoolYearLabel(activeYear != null ? activeYear.getStartYear() + "/" + activeYear.getEndYear() : null)
            .classId(classEntity.getId())
            .className(classEntity.getName())
            .semesterId(semester.getId())
            .semesterNumber(semester.getNumber())
            .totalActiveStudents(total)
            .passedCount(passedCount)
            .failedCount(failedCount)
            .passRate(passRate)
            .classAverage(avg)
            .highestGpa(highest)
            .lowestGpa(lowest)
            .activitiesWeight(actWeight)
            .examsWeight(examWeight)
            .topStudents(topStudents)
            .strugglingStudents(strugglingStudents)
            .rankings(results)
            .build();
    }

    /**
     * Full student profile including current semester breakdown and yearly GPA across all semesters in the student's school year.
     */
    @Transactional(readOnly = true)
    public StudentProfileDTO getStudentProfile(Long studentId, Long currentSemesterId) {
        return getStudentProfile(studentId, currentSemesterId, null);
    }

    @Transactional(readOnly = true)
    public StudentProfileDTO getStudentProfile(Long studentId, Long currentSemesterId, Long schoolYearId) {
        Student student = studentRepo.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + studentId));
        SchoolYear studentYear = student.getSchoolYear() != null
            ? student.getSchoolYear()
            : student.getStudentClass().getSchoolYear();
        if (schoolYearId != null && studentYear != null && !studentYear.getId().equals(schoolYearId)) {
            throw new BadRequestException("Student " + studentId + " does not belong to school year " + schoolYearId + ".");
        }
        GradingConfig config = getActiveConfig();
        BigDecimal cap = capMax(config);

        if (currentSemesterId != null) {
            Semester current = semesterRepo.findById(currentSemesterId)
                .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + currentSemesterId));
            if (studentYear != null && current.getSchoolYear() != null
                    && !current.getSchoolYear().getId().equals(studentYear.getId())) {
                throw new BadRequestException(
                    "Semester " + currentSemesterId + " does not belong to the student's school year."
                );
            }
        }

        List<Semester> allSemesters = studentYear != null
            ? semesterRepo.findBySchoolYearIdOrderByNumberAsc(studentYear.getId())
            : semesterRepo.findAll().stream()
                .sorted(Comparator.comparingInt(Semester::getNumber))
                .toList();

        Long classId = student.getStudentClass().getId();
        List<SemesterPerformanceDTO> performances = new ArrayList<>();
        List<BigDecimal> gpas = new ArrayList<>();
        List<BigDecimal> weights = new ArrayList<>();
        SemesterPerformanceDTO currentPerf = null;

        for (Semester sem : allSemesters) {
            ClassStatisticsDTO stats = computeClassStatistics(classId, sem.getId(), studentYear != null ? studentYear.getId() : null);
            StudentSemesterResultDTO found = stats.getRankings().stream()
                .filter(r -> r.getStudentId().equals(studentId))
                .findFirst()
                .orElseGet(() -> computeArchivedStudentSemesterResult(student, classId, sem, config, cap));

            SemesterPerformanceDTO perf = SemesterPerformanceDTO.builder()
                .semesterId(sem.getId())
                .semesterNumber(sem.getNumber())
                .semesterWeight(sem.getWeight())
                .classAverage(stats.getClassAverage())
                .result(found)
                .build();
            performances.add(perf);
            if (found != null) {
                gpas.add(found.getGpa());
                weights.add(sem.getWeight());
            }
            if (currentSemesterId != null && sem.getId().equals(currentSemesterId)) {
                currentPerf = perf;
            }
        }
        if (currentPerf == null && !performances.isEmpty()) {
            currentPerf = performances.get(0);
        }

        BigDecimal yearlyGpa = calculateYearlyGpa(gpas, weights, cap);
        StudentDTO studentDto = StudentDTO.builder()
            .id(student.getId())
            .massarCode(student.getMassarCode())
            .familyName(student.getFamilyName())
            .name(student.getName())
            .gender(student.getGender())
            .birthDate(student.getBirthDate())
            .birthPlace(student.getBirthPlace())
            .archived(student.isArchived())
            .classId(classId)
            .className(student.getStudentClass().getName())
            .schoolYearId(studentYear != null ? studentYear.getId() : null)
            .schoolYearLabel(studentYear != null ? studentYear.getStartYear() + "/" + studentYear.getEndYear() : null)
            .build();

        return StudentProfileDTO.builder()
            .schoolYearId(studentYear != null ? studentYear.getId() : null)
            .schoolYearLabel(studentYear != null ? studentYear.getStartYear() + "/" + studentYear.getEndYear() : null)
            .student(studentDto)
            .currentSemesterId(currentPerf != null ? currentPerf.getSemesterId() : null)
            .currentSemester(currentPerf)
            .semesters(performances)
            .yearlyGpa(yearlyGpa)
            .yearlyPassed(yearlyGpa.compareTo(config.getPassingGrade()) >= 0)
            .build();
    }

    private StudentSemesterResultDTO computeArchivedStudentSemesterResult(
        Student student,
        Long classId,
        Semester semester,
        GradingConfig config,
        BigDecimal cap
    ) {
        List<Student> activeStudents = studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(classId);
        List<Exam> exams = examRepo.findBySemesterIdOrderByNumberAsc(semester.getId());
        List<Activity> activities = activityRepo.findBySemesterIdOrderByNumberAsc(semester.getId());
        Map<Long, List<SubExam>> subExamsByExam = new HashMap<>();
        List<Long> semesterAssessmentIds = new ArrayList<>();
        for (Exam exam : exams) {
            semesterAssessmentIds.add(exam.getId());
            List<SubExam> subs = subExamRepo.findByExamIdOrderByNumberAsc(exam.getId());
            subExamsByExam.put(exam.getId(), subs);
            for (SubExam sub : subs) {
                semesterAssessmentIds.add(sub.getId());
            }
        }
        for (Activity activity : activities) {
            semesterAssessmentIds.add(activity.getId());
        }
        Map<Long, Map<Long, Grade>> gradesByStudent = loadGradesByStudent(classId, semesterAssessmentIds);
        Map<Long, BigDecimal> maxByActivity = new HashMap<>();
        for (Activity activity : activities) {
            BigDecimal maxVal = BigDecimal.ZERO;
            for (Student s : activeStudents) {
                Grade g = gradesByStudent.getOrDefault(s.getId(), Map.of()).get(activity.getId());
                if (g != null && !g.isAbsent() && g.getValue() != null && g.getValue().compareTo(maxVal) > 0) {
                    maxVal = g.getValue();
                }
            }
            Grade own = gradesByStudent.getOrDefault(student.getId(), Map.of()).get(activity.getId());
            if (own != null && !own.isAbsent() && own.getValue() != null && own.getValue().compareTo(maxVal) > 0) {
                maxVal = own.getValue();
            }
            maxByActivity.put(activity.getId(), maxVal);
        }
        BigDecimal actWeight = semester.getActivitiesWeight() != null ? semester.getActivitiesWeight() : config.getActivityWeight();
        BigDecimal examWeight = semester.getExamsWeight() != null ? semester.getExamsWeight() : config.getExamWeightPercent();
        return computeSingleStudentResult(
            student,
            gradesByStudent.getOrDefault(student.getId(), Map.of()),
            exams,
            subExamsByExam,
            activities,
            maxByActivity,
            examWeight,
            actWeight,
            config,
            cap
        );
    }

    private StudentSemesterResultDTO computeSingleStudentResult(
        Student student,
        Map<Long, Grade> studentGrades,
        List<Exam> exams,
        Map<Long, List<SubExam>> subExamsByExam,
        List<Activity> activities,
        Map<Long, BigDecimal> maxByActivity,
        BigDecimal examWeight,
        BigDecimal actWeight,
        GradingConfig config,
        BigDecimal cap
    ) {
        List<BigDecimal> examTotals = new ArrayList<>();
        List<ExamBreakdownDTO> examBreakdowns = new ArrayList<>();
        BigDecimal examsAggregate = BigDecimal.ZERO;

        for (Exam exam : exams) {
            List<SubExam> subExams = subExamsByExam.getOrDefault(exam.getId(), List.of());
            BigDecimal et;
            Map<Long, BigDecimal> subScoreMap = new LinkedHashMap<>();
            boolean hasAny = false;

            if (!subExams.isEmpty()) {
                for (SubExam sub : subExams) {
                    Grade sg = studentGrades.get(sub.getId());
                    if (sg != null) {
                        hasAny = true;
                        BigDecimal val = sg.isAbsent() ? ZERO : sg.getValue();
                        subScoreMap.put(sub.getId(), val);
                    } else {
                        subScoreMap.put(sub.getId(), null);
                    }
                }
                et = calculateWeightedExamTotal(subExams, subScoreMap, cap);
            } else {
                Grade g = studentGrades.get(exam.getId());
                if (g == null) {
                    et = ZERO;
                } else {
                    hasAny = true;
                    if (g.isAbsent()) {
                        et = ZERO;
                    } else if (g.getOfficialValue() != null || g.getIntegratedValue() != null) {
                        et = calculateExamTotal(g.getOfficialValue(), g.getIntegratedValue(), config);
                    } else {
                        et = clamp(g.getValue(), ZERO, cap);
                    }
                }
            }

            examTotals.add(et);
            BigDecimal ewFactor = nonNegativeOr(exam.getWeight(), BigDecimal.ZERO).divide(HUNDRED, MC);
            examsAggregate = examsAggregate.add(et.multiply(ewFactor, MC), MC);

            examBreakdowns.add(ExamBreakdownDTO.builder()
                .examId(exam.getId())
                .examNumber(exam.getNumber())
                .title(exam.getTitle() != null ? exam.getTitle() : "Exam " + exam.getNumber())
                .weight(exam.getWeight())
                .examTotal(et)
                .subExamScores(subScoreMap)
                .hasAnyScore(hasAny)
                .build());
        }
        examsAggregate = clamp(examsAggregate, ZERO, cap);

        Map<String, BigDecimal> normalizedActivities = new LinkedHashMap<>();
        List<ActivityBreakdownDTO> activityBreakdowns = new ArrayList<>();
        BigDecimal iat = BigDecimal.ZERO;

        for (Activity activity : activities) {
            Grade g = studentGrades.get(activity.getId());
            boolean hasScore = g != null;
            BigDecimal maxAct = positiveOr(activity.getMaxScore(), config.getActivityMaxScore());
            BigDecimal raw = (!hasScore || g.isAbsent()) ? ZERO : clamp(g.getValue(), ZERO, maxAct);
            BigDecimal classMax = maxByActivity.getOrDefault(activity.getId(), BigDecimal.ZERO);

            BigDecimal normalized = activity.getActivityType().isInverseScoring()
                ? calculateInverseActivityScore(raw, classMax, maxAct)
                : calculateDirectActivityScore(raw, classMax, maxAct);

            // Scale activity contribution by its configured weight slider (default 25% of 20 = 5.00 -> P+B+A+N)
            BigDecimal awFactor = nonNegativeOr(activity.getWeight(), BigDecimal.ZERO).divide(HUNDRED, MC);
            BigDecimal contribution = normalized.divide(maxAct, MC).multiply(cap, MC).multiply(awFactor, MC);
            iat = iat.add(contribution, MC);

            String actName = activity.getActivityType().getName();
            normalizedActivities.put(actName, normalized);
            activityBreakdowns.add(ActivityBreakdownDTO.builder()
                .activityId(activity.getId())
                .name(actName)
                .inverseScoring(activity.getActivityType().isInverseScoring())
                .maxScore(maxAct)
                .weight(activity.getWeight())
                .rawScore(hasScore ? raw : null)
                .normalizedScore(normalized)
                .hasScore(hasScore)
                .build());
        }
        BigDecimal clampedIat = clamp(iat, ZERO, cap);
        BigDecimal gpa = calculateWeightedSemesterGpa(examsAggregate, clampedIat, examWeight, actWeight, cap);
        boolean passed = gpa.compareTo(config.getPassingGrade()) >= 0;

        return StudentSemesterResultDTO.builder()
            .studentId(student.getId())
            .massarCode(student.getMassarCode())
            .fullName(student.getFamilyName() + " " + student.getName())
            .familyName(student.getFamilyName())
            .firstName(student.getName())
            .examTotals(examTotals)
            .examBreakdowns(examBreakdowns)
            .normalizedActivities(normalizedActivities)
            .activityBreakdowns(activityBreakdowns)
            .examsAggregate(examsAggregate)
            .integratedActivitiesTotal(clampedIat)
            .gpa(gpa)
            .passed(passed)
            .build();
    }

    private Map<Long, Map<Long, Grade>> loadGradesByStudent(Long classId) {
        Map<Long, Map<Long, Grade>> map = new HashMap<>();
        for (Grade grade : gradeRepo.findByStudentStudentClassId(classId)) {
            map.computeIfAbsent(grade.getStudent().getId(), k -> new HashMap<>())
                .put(grade.getAssessment().getId(), grade);
        }
        return map;
    }

    private Map<Long, Map<Long, Grade>> loadGradesByStudent(Long classId, List<Long> assessmentIds) {
        if (assessmentIds == null || assessmentIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, Map<Long, Grade>> map = new HashMap<>();
        for (Grade grade : gradeRepo.findByStudentStudentClassIdAndAssessmentIdIn(classId, assessmentIds)) {
            map.computeIfAbsent(grade.getStudent().getId(), k -> new HashMap<>())
                .put(grade.getAssessment().getId(), grade);
        }
        return map;
    }

    private BigDecimal capMax(GradingConfig config) {
        if (config == null || config.getExamMaxScore() == null) {
            return TWENTY;
        }
        return clamp(config.getExamMaxScore(), BigDecimal.ONE, TWENTY);
    }

    private BigDecimal positiveOr(BigDecimal val, BigDecimal fallback) {
        return (val != null && val.compareTo(BigDecimal.ZERO) > 0) ? val : fallback;
    }

    private BigDecimal nonNegativeOr(BigDecimal val, BigDecimal fallback) {
        return (val != null && val.compareTo(BigDecimal.ZERO) >= 0) ? val : fallback;
    }

    private BigDecimal clamp(BigDecimal value, BigDecimal min, BigDecimal max) {
        if (value == null) {
            return scale(min);
        }
        if (value.compareTo(min) < 0) {
            return scale(min);
        }
        if (value.compareTo(max) > 0) {
            return scale(max);
        }
        return scale(value);
    }

    private BigDecimal scale(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private void validatePositive(BigDecimal value, String field) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException(field + " must be greater than 0.");
        }
    }

    private void validateNonNegative(BigDecimal value, String field) {
        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException(field + " must be >= 0.");
        }
    }
}
