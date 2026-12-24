package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.ApiDTOs.*;
import stud.app.Entities.*;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

/**
 * Manages school years, semesters, exams, sub-exams, and activities with:
 * - Synced weight validation (every corresponding slider group sums to <= 100%).
 * - Safe deletion protection: refuses to delete any semester, exam, sub-exam,
 *   or activity that still has recorded grades (HTTP 409 Conflict).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class SchoolYearService {

    public static final int MIN_SEMESTERS_PER_YEAR = 2;
    public static final int MIN_EXAMS_PER_SEMESTER = 1;
    public static final int MIN_SUB_EXAMS_PER_EXAM = 1;
    private static final BigDecimal HUNDRED = new BigDecimal("100.00");

    private final SchoolYearRepo schoolYearRepo;
    private final SemesterRepo semesterRepo;
    private final ExamRepo examRepo;
    private final SubExamRepo subExamRepo;
    private final ActivityRepo activityRepo;
    private final ActivityTypeRepo activityTypeRepo;
    private final GradeRepo gradeRepo;

    @Transactional(readOnly = true)
    public List<SchoolYearDTO> getAll() {
        return schoolYearRepo.findAllByOrderByStartYearDescEndYearDesc().stream()
            .map(this::toYearDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<SemesterDTO> getSemestersForYear(Long schoolYearId) {
        if (!schoolYearRepo.existsById(schoolYearId)) {
            throw new ResourceNotFoundException("School year not found: " + schoolYearId);
        }
        return semesterRepo.findBySchoolYearIdOrderByNumberAsc(schoolYearId).stream()
            .map(this::toSemesterDto)
            .toList();
    }

    public SchoolYearDTO createSchoolYear(int startYear, int endYear) {
        if (endYear != startYear + 1) {
            throw new BadRequestException("School year must span consecutive years (e.g., 2025 and 2026).");
        }
        if (schoolYearRepo.findByStartYearAndEndYear(startYear, endYear).isPresent()) {
            throw new ConflictException("School year already exists: " + startYear + "/" + endYear);
        }
        SchoolYear year = schoolYearRepo.save(SchoolYear.builder()
            .startYear(startYear)
            .endYear(endYear)
            .build());

        BigDecimal semWeight = evenWeight(MIN_SEMESTERS_PER_YEAR);
        List<Semester> created = new ArrayList<>();
        for (int num = 1; num <= MIN_SEMESTERS_PER_YEAR; num++) {
            created.add(createDefaultSemester(year, num, semWeight));
        }
        year.setSemesters(created);
        return toYearDto(year);
    }

    public SemesterDTO addSemester(Long schoolYearId) {
        SchoolYear year = schoolYearRepo.findById(schoolYearId)
            .orElseThrow(() -> new ResourceNotFoundException("School year not found: " + schoolYearId));
        List<Semester> existing = semesterRepo.findBySchoolYearIdOrderByNumberAsc(schoolYearId);
        int nextNumber = existing.isEmpty() ? 1 : existing.get(existing.size() - 1).getNumber() + 1;

        // Rebalance evenly only if adding a new semester keeps sum <= 100%
        BigDecimal currentSum = existing.stream()
            .map(Semester::getWeight)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = HUNDRED.subtract(currentSum);
        BigDecimal newWeight = remaining.compareTo(BigDecimal.ZERO) > 0
            ? remaining.setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;

        return toSemesterDto(createDefaultSemester(year, nextNumber, newWeight));
    }

    public void deleteSemester(Long semesterId) {
        Semester semester = semesterRepo.findById(semesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + semesterId));
        long count = semesterRepo.countBySchoolYearId(semester.getSchoolYear().getId());
        if (count <= MIN_SEMESTERS_PER_YEAR) {
            throw new BadRequestException("Cannot delete semester: minimum of " + MIN_SEMESTERS_PER_YEAR + " semesters required (SRS III.20).");
        }
        long gradeCount = countGradesForSemester(semesterId);
        if (gradeCount > 0) {
            throw new ConflictException(
                "Cannot delete Semester " + semester.getNumber() + ": it still has " + gradeCount
                    + " recorded grade(s). Please remove those grades manually first."
            );
        }
        semesterRepo.delete(semester);
    }

    public SchoolYearDTO updateSemesterWeights(Long schoolYearId, YearSemesterWeightsRequest request) {
        SchoolYear year = schoolYearRepo.findById(schoolYearId)
            .orElseThrow(() -> new ResourceNotFoundException("School year not found: " + schoolYearId));
        if (request.getSemesters() == null || request.getSemesters().isEmpty()) {
            throw new BadRequestException("No semester weights provided.");
        }
        validateSumNotExceeds100(request.getSemesters(), "Semester weights");

        for (WeightItem item : request.getSemesters()) {
            Semester sem = semesterRepo.findById(item.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + item.getId()));
            if (!sem.getSchoolYear().getId().equals(schoolYearId)) {
                throw new BadRequestException("Semester " + item.getId() + " does not belong to school year " + schoolYearId);
            }
            sem.setWeight(clampWeight(item.getWeight()));
            semesterRepo.save(sem);
        }
        return toYearDto(year);
    }

    public SemesterDTO updateSemesterStructure(Long semesterId, SemesterWeightsUpdateRequest req) {
        Semester semester = semesterRepo.findById(semesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + semesterId));

        if (req.getWeight() != null) {
            BigDecimal otherSum = semesterRepo.findBySchoolYearIdOrderByNumberAsc(semester.getSchoolYear().getId())
                .stream()
                .filter(s -> !s.getId().equals(semesterId))
                .map(Semester::getWeight)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (otherSum.add(req.getWeight()).compareTo(HUNDRED) > 0) {
                throw new BadRequestException("Total semester weights in this school year cannot exceed 100%.");
            }
            semester.setWeight(clampWeight(req.getWeight()));
        }

        if (req.getActivitiesWeight() != null || req.getExamsWeight() != null) {
            BigDecimal actW = req.getActivitiesWeight() != null ? clampWeight(req.getActivitiesWeight()) : semester.getActivitiesWeight();
            BigDecimal exW = req.getExamsWeight() != null ? clampWeight(req.getExamsWeight()) : semester.getExamsWeight();
            if (actW.add(exW).compareTo(HUNDRED) > 0) {
                throw new BadRequestException("Activities weight + Exams weight cannot exceed 100%.");
            }
            semester.setActivitiesWeight(actW);
            semester.setExamsWeight(exW);
        }

        if (req.getExams() != null && !req.getExams().isEmpty()) {
            validateSumNotExceeds100(req.getExams(), "Exam weights");
            for (WeightItem item : req.getExams()) {
                Exam exam = examRepo.findById(item.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Exam not found: " + item.getId()));
                if (!exam.getSemester().getId().equals(semesterId)) {
                    throw new BadRequestException("Exam " + item.getId() + " does not belong to semester " + semesterId);
                }
                if (item.getTitle() != null && !item.getTitle().isBlank()) {
                    exam.setTitle(item.getTitle().trim());
                }
                if (item.getWeight() != null) {
                    exam.setWeight(clampWeight(item.getWeight()));
                }
                examRepo.save(exam);
            }
        }

        if (req.getSubExams() != null && !req.getSubExams().isEmpty()) {
            // Group sub-exams by parent exam and verify each group sum <= 100%
            var byExam = new java.util.HashMap<Long, List<WeightItem>>();
            for (WeightItem item : req.getSubExams()) {
                SubExam sub = subExamRepo.findById(item.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Sub-exam not found: " + item.getId()));
                if (!sub.getExam().getSemester().getId().equals(semesterId)) {
                    throw new BadRequestException("Sub-exam " + item.getId() + " does not belong to semester " + semesterId);
                }
                byExam.computeIfAbsent(sub.getExam().getId(), k -> new ArrayList<>()).add(item);
            }
            for (var entry : byExam.entrySet()) {
                validateSumNotExceeds100(entry.getValue(), "Sub-exam weights for exam " + entry.getKey());
            }
            for (WeightItem item : req.getSubExams()) {
                SubExam sub = subExamRepo.findById(item.getId()).orElseThrow();
                if (item.getTitle() != null && !item.getTitle().isBlank()) {
                    sub.setTitle(item.getTitle().trim());
                }
                if (item.getWeight() != null) {
                    sub.setWeight(clampWeight(item.getWeight()));
                }
                if (item.getMaxScore() != null) {
                    if (item.getMaxScore().compareTo(BigDecimal.ONE) < 0 || item.getMaxScore().compareTo(new BigDecimal("20")) > 0) {
                        throw new BadRequestException("Sub-exam maxScore must be between 1 and 20.");
                    }
                    sub.setMaxScore(item.getMaxScore().setScale(2, RoundingMode.HALF_UP));
                }
                subExamRepo.save(sub);
            }
        }

        if (req.getActivities() != null && !req.getActivities().isEmpty()) {
            validateSumNotExceeds100(req.getActivities(), "Integrated activity weights");
            for (WeightItem item : req.getActivities()) {
                Activity act = activityRepo.findById(item.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Activity not found: " + item.getId()));
                if (!act.getSemester().getId().equals(semesterId)) {
                    throw new BadRequestException("Activity " + item.getId() + " does not belong to semester " + semesterId);
                }
                if (item.getWeight() != null) {
                    act.setWeight(clampWeight(item.getWeight()));
                }
                if (item.getMaxScore() != null && item.getMaxScore().compareTo(BigDecimal.ZERO) > 0) {
                    if (item.getMaxScore().compareTo(new BigDecimal("20")) > 0) {
                        throw new BadRequestException("Activity maxScore cannot exceed 20.");
                    }
                    act.setMaxScore(item.getMaxScore().setScale(2, RoundingMode.HALF_UP));
                }
                if (item.getInverseScoring() != null) {
                    ActivityType type = act.getActivityType();
                    type.setInverseScoring(item.getInverseScoring());
                    activityTypeRepo.save(type);
                }
                activityRepo.save(act);
            }
        }

        return toSemesterDto(semesterRepo.save(semester));
    }

    public Semester createDefaultSemester(SchoolYear year, int number, BigDecimal weight) {
        List<ActivityType> defaultTypes = activityTypeRepo.findAll();
        Semester semester = semesterRepo.save(Semester.builder()
            .number(number)
            .weight(clampWeight(weight))
            .activitiesWeight(new BigDecimal("50.00"))
            .examsWeight(new BigDecimal("50.00"))
            .numExams(MIN_EXAMS_PER_SEMESTER)
            .numActivities(defaultTypes.size())
            .schoolYear(year)
            .build());

        Exam defaultExam = examRepo.save(Exam.builder()
            .number(1)
            .title("Exam 1")
            .weight(new BigDecimal("100.00"))
            .semester(semester)
            .build());

        SubExam oe = subExamRepo.save(SubExam.builder()
            .number(1)
            .title("Official Exam")
            .weight(new BigDecimal("50.00"))
            .maxScore(new BigDecimal("20.00"))
            .exam(defaultExam)
            .build());
        SubExam ie = subExamRepo.save(SubExam.builder()
            .number(2)
            .title("Integrated Exam")
            .weight(new BigDecimal("50.00"))
            .maxScore(new BigDecimal("20.00"))
            .exam(defaultExam)
            .build());
        defaultExam.setSubExams(new ArrayList<>(List.of(oe, ie)));
        semester.getExams().add(defaultExam);

        BigDecimal actWeight = defaultTypes.isEmpty() ? BigDecimal.ZERO : evenWeight(defaultTypes.size());
        int idx = 1;
        for (ActivityType type : defaultTypes) {
            Activity act = activityRepo.save(Activity.builder()
                .number(idx++)
                .weight(actWeight)
                .maxScore(new BigDecimal("5.00"))
                .semester(semester)
                .activityType(type)
                .build());
            semester.getActivities().add(act);
        }
        return semester;
    }

    public long countGradesForSemester(Long semesterId) {
        List<Long> assessmentIds = new ArrayList<>();
        for (Exam exam : examRepo.findBySemesterIdOrderByNumberAsc(semesterId)) {
            assessmentIds.add(exam.getId());
            for (SubExam sub : subExamRepo.findByExamIdOrderByNumberAsc(exam.getId())) {
                assessmentIds.add(sub.getId());
            }
        }
        for (Activity act : activityRepo.findBySemesterIdOrderByNumberAsc(semesterId)) {
            assessmentIds.add(act.getId());
        }
        return assessmentIds.isEmpty() ? 0 : gradeRepo.countByAssessmentIdIn(assessmentIds);
    }

    public long countGradesForExam(Long examId) {
        List<Long> assessmentIds = new ArrayList<>();
        assessmentIds.add(examId);
        for (SubExam sub : subExamRepo.findByExamIdOrderByNumberAsc(examId)) {
            assessmentIds.add(sub.getId());
        }
        return gradeRepo.countByAssessmentIdIn(assessmentIds);
    }

    public SchoolYearDTO toYearDto(SchoolYear y) {
        List<SemesterDTO> semesters = semesterRepo.findBySchoolYearIdOrderByNumberAsc(y.getId())
            .stream().map(this::toSemesterDto).toList();
        return SchoolYearDTO.builder()
            .id(y.getId())
            .startYear(y.getStartYear())
            .endYear(y.getEndYear())
            .semesters(semesters)
            .build();
    }

    public SemesterDTO toSemesterDto(Semester s) {
        SchoolYear y = s.getSchoolYear();
        List<ExamDTO> exams = examRepo.findBySemesterIdOrderByNumberAsc(s.getId())
            .stream().map(this::toExamDto).toList();
        List<ActivityDTO> activities = activityRepo.findBySemesterIdOrderByNumberAsc(s.getId())
            .stream().map(this::toActivityDto).toList();
        return SemesterDTO.builder()
            .id(s.getId())
            .number(s.getNumber())
            .weight(s.getWeight())
            .activitiesWeight(s.getActivitiesWeight())
            .examsWeight(s.getExamsWeight())
            .numExams(exams.size())
            .numActivities(activities.size())
            .schoolYearId(y != null ? y.getId() : null)
            .schoolYearLabel(y != null ? y.getStartYear() + "/" + y.getEndYear() : null)
            .gradeCount(countGradesForSemester(s.getId()))
            .exams(exams)
            .activities(activities)
            .build();
    }

    public ExamDTO toExamDto(Exam e) {
        List<SubExamDTO> subs = subExamRepo.findByExamIdOrderByNumberAsc(e.getId())
            .stream().map(this::toSubExamDto).toList();
        return ExamDTO.builder()
            .id(e.getId())
            .number(e.getNumber())
            .title(e.getTitle() != null ? e.getTitle() : "Exam " + e.getNumber())
            .weight(e.getWeight())
            .semesterId(e.getSemester().getId())
            .gradeCount(countGradesForExam(e.getId()))
            .subExams(subs)
            .build();
    }

    public SubExamDTO toSubExamDto(SubExam sub) {
        return SubExamDTO.builder()
            .id(sub.getId())
            .number(sub.getNumber())
            .title(sub.getTitle())
            .weight(sub.getWeight())
            .maxScore(sub.getMaxScore())
            .examId(sub.getExam().getId())
            .gradeCount(gradeRepo.countByAssessmentId(sub.getId()))
            .build();
    }

    public ActivityDTO toActivityDto(Activity a) {
        return ActivityDTO.builder()
            .id(a.getId())
            .number(a.getNumber())
            .semesterId(a.getSemester().getId())
            .activityTypeId(a.getActivityType().getId())
            .activityTypeName(a.getActivityType().getName())
            .inverseScoring(a.getActivityType().isInverseScoring())
            .weight(a.getWeight())
            .maxScore(a.getMaxScore())
            .gradeCount(gradeRepo.countByAssessmentId(a.getId()))
            .build();
    }

    private BigDecimal evenWeight(int count) {
        return HUNDRED.divide(BigDecimal.valueOf(count), 2, RoundingMode.FLOOR);
    }

    private BigDecimal clampWeight(BigDecimal val) {
        if (val == null || val.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if (val.compareTo(HUNDRED) > 0) {
            return HUNDRED;
        }
        return val.setScale(2, RoundingMode.HALF_UP);
    }

    private void validateSumNotExceeds100(List<WeightItem> items, String label) {
        BigDecimal sum = items.stream()
            .map(i -> i.getWeight() != null ? i.getWeight() : BigDecimal.ZERO)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sum.compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
            throw new BadRequestException(label + " cannot exceed 100% (got " + sum + "%).");
        }
    }
}
