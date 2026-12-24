package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.AiDTOs.*;
import stud.app.DataTransmissionObjects.GradingDTOs.*;
import stud.app.Entities.*;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

/**
 * Integrates Noqta / MassarAI directly with the Google Gemini REST API.
 *
 * Every chat turn builds a fresh, compact snapshot of the ENTIRE application
 * database (professor, school, grading config, school years, semesters, exams,
 * sub-exams, activities, all classes, all active/archived students, raw grades,
 * absences, remarks, and computed GPAs/rankings) and injects it into Gemini's
 * system instruction so answers are strictly grounded in live workspace data.
 *
 * The API key is kept strictly server-side (loaded from GEMINI_API_KEY / Backend/.env)
 * and sent via the x-goog-api-key header (compatible with both AQ.* and AIza* keys).
 */
@Service
@RequiredArgsConstructor
public class GeminiAiService {

    private static final int MAX_HISTORY_MESSAGES = 20;
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(60);

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(15))
        .build();

    private final ProfessorRepo professorRepo;
    private final SchoolRepo schoolRepo;
    private final ClassEntityRepo classRepo;
    private final StudentRepo studentRepo;
    private final SchoolYearRepo schoolYearRepo;
    private final SemesterRepo semesterRepo;
    private final ExamRepo examRepo;
    private final SubExamRepo subExamRepo;
    private final ActivityTypeRepo activityTypeRepo;
    private final ActivityRepo activityRepo;
    private final GradeRepo gradeRepo;
    private final GradingService gradingService;

    @Value("${studapp.gemini.api-key:}")
    private String apiKey;

    @Value("${studapp.gemini.model:gemini-3.5-flash-lite}")
    private String model;

    @Value("${studapp.gemini.base-url:https://generativelanguage.googleapis.com/v1beta}")
    private String baseUrl;

    @Transactional(readOnly = true)
    public AiStatusResponse getStatus() {
        return getStatus(null);
    }

    @Transactional(readOnly = true)
    public AiStatusResponse getStatus(Long schoolYearId) {
        if (schoolYearId != null) {
            SchoolYear year = schoolYearRepo.findById(schoolYearId)
                .orElseThrow(() -> new ResourceNotFoundException("School year not found: " + schoolYearId));
            return AiStatusResponse.builder()
                .configured(isConfigured())
                .model(resolveModel())
                .schoolYearId(year.getId())
                .schoolYearLabel(year.getStartYear() + "/" + year.getEndYear())
                .totalClasses((int) classRepo.countBySchoolYearId(year.getId()))
                .totalStudents((int) studentRepo.countBySchoolYearId(year.getId()))
                .totalGrades(gradeRepo.countByStudentSchoolYearId(year.getId()))
                .totalSemesters((int) semesterRepo.countBySchoolYearId(year.getId()))
                .build();
        }
        return AiStatusResponse.builder()
            .configured(isConfigured())
            .model(resolveModel())
            .totalClasses((int) classRepo.count())
            .totalStudents((int) studentRepo.count())
            .totalGrades(gradeRepo.count())
            .totalSemesters((int) semesterRepo.count())
            .build();
    }

    @Transactional(readOnly = true)
    public AiChatResponse chat(AiChatRequest req) {
        if (req == null || req.getMessage() == null || req.getMessage().isBlank()) {
            throw new BadRequestException("Message cannot be empty.");
        }
        if (!isConfigured()) {
            throw new BadRequestException(
                "Gemini API key is not configured on the backend. Set GEMINI_API_KEY in Backend/.env or environment variables."
            );
        }

        String language = normalizeLanguage(req.getLanguage());
        String tone = (req.getTone() != null && !req.getTone().isBlank())
            ? req.getTone().trim()
            : "Formal Massar";

        SchoolYear focusedYear = req.getSchoolYearId() != null
            ? schoolYearRepo.findById(req.getSchoolYearId())
                .orElseThrow(() -> new ResourceNotFoundException("School year not found: " + req.getSchoolYearId()))
            : null;

        ClassEntity focusedClass = req.getClassId() != null
            ? classRepo.findById(req.getClassId())
                .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + req.getClassId()))
            : null;
        Semester focusedSemester = req.getSemesterId() != null
            ? semesterRepo.findById(req.getSemesterId())
                .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + req.getSemesterId()))
            : null;
        Student focusedStudent = req.getStudentId() != null
            ? studentRepo.findById(req.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + req.getStudentId()))
            : null;

        if (focusedYear != null) {
            if (focusedClass != null && focusedClass.getSchoolYear() != null
                    && !focusedClass.getSchoolYear().getId().equals(focusedYear.getId())) {
                throw new BadRequestException("Selected class does not belong to school year " + focusedYear.getId() + ".");
            }
            if (focusedSemester != null && focusedSemester.getSchoolYear() != null
                    && !focusedSemester.getSchoolYear().getId().equals(focusedYear.getId())) {
                throw new BadRequestException("Selected semester does not belong to school year " + focusedYear.getId() + ".");
            }
            if (focusedStudent != null && focusedStudent.getSchoolYear() != null
                    && !focusedStudent.getSchoolYear().getId().equals(focusedYear.getId())) {
                throw new BadRequestException("Selected student does not belong to school year " + focusedYear.getId() + ".");
            }
        }

        if (focusedYear == null) {
            if (focusedSemester != null && focusedSemester.getSchoolYear() != null) {
                focusedYear = focusedSemester.getSchoolYear();
            } else if (focusedClass != null && focusedClass.getSchoolYear() != null) {
                focusedYear = focusedClass.getSchoolYear();
            } else if (focusedStudent != null && focusedStudent.getSchoolYear() != null) {
                focusedYear = focusedStudent.getSchoolYear();
            }
        }

        if (focusedClass == null && focusedStudent != null) {
            focusedClass = focusedStudent.getStudentClass();
        }
        if (focusedSemester == null) {
            if (focusedYear != null) {
                focusedSemester = semesterRepo.findBySchoolYearIdOrderByNumberAsc(focusedYear.getId()).stream()
                    .findFirst().orElse(null);
            } else {
                focusedSemester = semesterRepo.findAll().stream()
                    .min(Comparator.comparingInt(Semester::getNumber))
                    .orElse(null);
            }
        }

        DatabaseSnapshot snapshot = buildDatabaseSnapshot(focusedYear, focusedClass, focusedSemester, focusedStudent);
        String systemPrompt = buildSystemPrompt(
            snapshot.text(),
            focusedYear,
            focusedClass,
            focusedSemester,
            focusedStudent,
            language,
            tone
        );

        String requestBody = buildGeminiPayload(systemPrompt, req.getHistory(), req.getMessage().trim());
        GeminiResult result = callGeminiApi(requestBody);

        snapshot.summary().setPromptTokens(result.promptTokens());
        snapshot.summary().setCompletionTokens(result.completionTokens());

        String yearLabel = focusedYear != null
            ? focusedYear.getStartYear() + "/" + focusedYear.getEndYear()
            : null;
        String semesterLabel = focusedSemester != null
            ? "Semester " + focusedSemester.getNumber()
                + (focusedSemester.getSchoolYear() != null
                    ? " (" + focusedSemester.getSchoolYear().getStartYear() + "/" + focusedSemester.getSchoolYear().getEndYear() + ")"
                    : "")
            : null;

        return AiChatResponse.builder()
            .reply(result.text())
            .model(resolveModel())
            .language(language)
            .schoolYearId(focusedYear != null ? focusedYear.getId() : null)
            .schoolYearLabel(yearLabel)
            .classId(focusedClass != null ? focusedClass.getId() : null)
            .className(focusedClass != null ? focusedClass.getName() : null)
            .semesterId(focusedSemester != null ? focusedSemester.getId() : null)
            .semesterLabel(semesterLabel)
            .studentId(focusedStudent != null ? focusedStudent.getId() : null)
            .studentName(focusedStudent != null ? focusedStudent.getFamilyName() + " " + focusedStudent.getName() : null)
            .contextSummary(snapshot.summary())
            .build();
    }

    /**
     * Builds a complete, compact text snapshot of the workspace database, strictly scoped
     * to focusedYear when provided so no cross-year data leaks into Gemini context.
     */
    @Transactional(readOnly = true)
    DatabaseSnapshot buildDatabaseSnapshot(
        ClassEntity focusedClass,
        Semester focusedSemester,
        Student focusedStudent
    ) {
        return buildDatabaseSnapshot(null, focusedClass, focusedSemester, focusedStudent);
    }

    @Transactional(readOnly = true)
    DatabaseSnapshot buildDatabaseSnapshot(
        SchoolYear focusedYear,
        ClassEntity focusedClass,
        Semester focusedSemester,
        Student focusedStudent
    ) {
        List<Professor> professors = professorRepo.findAll();
        List<School> schools = schoolRepo.findAll();
        GradingConfig config = gradingService.getActiveConfig();
        List<SchoolYear> years = focusedYear != null
            ? List.of(focusedYear)
            : schoolYearRepo.findAllByOrderByStartYearDescEndYearDesc();
        List<Semester> allSemesters = (focusedYear != null
                ? semesterRepo.findBySchoolYearIdOrderByNumberAsc(focusedYear.getId())
                : semesterRepo.findAll())
            .stream()
            .sorted(Comparator
                .comparing((Semester s) -> s.getSchoolYear() != null ? s.getSchoolYear().getStartYear() : 0)
                .thenComparingInt(Semester::getNumber))
            .toList();
        List<ActivityType> activityTypes = activityTypeRepo.findAll();
        List<ClassEntity> classes = (focusedYear != null
                ? classRepo.findBySchoolYearIdOrderByNameAsc(focusedYear.getId())
                : classRepo.findAll())
            .stream()
            .sorted(Comparator.comparing(c -> c.getName() != null ? c.getName() : ""))
            .toList();
        List<Student> allStudents = (focusedYear != null
                ? studentRepo.findBySchoolYearIdOrderByFamilyNameAscNameAsc(focusedYear.getId())
                : studentRepo.findAll())
            .stream()
            .sorted(Comparator
                .comparing((Student s) -> s.getStudentClass() != null ? s.getStudentClass().getName() : "")
                .thenComparing(s -> s.getFamilyName() != null ? s.getFamilyName() : "")
                .thenComparing(s -> s.getName() != null ? s.getName() : ""))
            .toList();
        List<Grade> allGrades = focusedYear != null
            ? gradeRepo.findByStudentSchoolYearId(focusedYear.getId())
            : gradeRepo.findAll();

        // Index grades by studentId -> assessmentId -> Grade
        Map<Long, Map<Long, Grade>> gradesByStudent = new HashMap<>();
        for (Grade g : allGrades) {
            if (g.getStudent() == null || g.getAssessment() == null) continue;
            gradesByStudent
                .computeIfAbsent(g.getStudent().getId(), k -> new HashMap<>())
                .put(g.getAssessment().getId(), g);
        }

        // Index students by classId
        Map<Long, List<Student>> studentsByClass = new HashMap<>();
        int activeCount = 0;
        int archivedCount = 0;
        for (Student s : allStudents) {
            if (s.isArchived()) archivedCount++;
            else activeCount++;
            if (s.getStudentClass() != null) {
                studentsByClass.computeIfAbsent(s.getStudentClass().getId(), k -> new ArrayList<>()).add(s);
            }
        }

        // Index assessments by semester
        Map<Long, List<Exam>> examsBySemester = new HashMap<>();
        Map<Long, List<SubExam>> subExamsByExam = new HashMap<>();
        Map<Long, List<Activity>> activitiesBySemester = new HashMap<>();
        for (Semester sem : allSemesters) {
            List<Exam> exams = examRepo.findBySemesterIdOrderByNumberAsc(sem.getId());
            examsBySemester.put(sem.getId(), exams);
            for (Exam ex : exams) {
                subExamsByExam.put(ex.getId(), subExamRepo.findByExamIdOrderByNumberAsc(ex.getId()));
            }
            activitiesBySemester.put(sem.getId(), activityRepo.findBySemesterIdOrderByNumberAsc(sem.getId()));
        }

        StringBuilder sb = new StringBuilder(16_384);
        sb.append("=== NOQTA FULL DATABASE SNAPSHOT ===\n\n");

        // 1. Professor & Subject
        sb.append("## PROFESSORS\n");
        if (professors.isEmpty()) {
            sb.append("(none)\n");
        } else {
            for (Professor p : professors) {
                sb.append("- ").append(p.getFamilyName()).append(' ').append(p.getName())
                    .append(" | username=").append(p.getUsername())
                    .append(" | gender=").append(p.getGender() != null ? p.getGender() : "N/A")
                    .append(" | subject=").append(p.getSubject() != null ? p.getSubject().getName() : "N/A")
                    .append('\n');
            }
        }

        // 2. Schools
        sb.append("\n## SCHOOLS\n");
        if (schools.isEmpty()) {
            sb.append("(none)\n");
        } else {
            for (School sc : schools) {
                sb.append("- ").append(sc.getName())
                    .append(" | academy=").append(orDash(sc.getAcademy()))
                    .append(" | province=").append(orDash(sc.getProvince()))
                    .append(" | municipality=").append(orDash(sc.getMunicipality()))
                    .append(" | city=").append(orDash(sc.getCity()))
                    .append('\n');
            }
        }

        // 3. Global Grading Config
        sb.append("\n## GRADING CONFIG\n");
        sb.append("passingGrade=").append(fmt(config.getPassingGrade()))
            .append("/20 | defaultExamsWeight=").append(fmt(config.getExamWeightPercent()))
            .append("% | defaultActivitiesWeight=").append(fmt(config.getActivityWeight()))
            .append("% | examMaxScore=").append(fmt(config.getExamMaxScore()))
            .append(" | activityMaxScore=").append(fmt(config.getActivityMaxScore()))
            .append(" | officialExamWeight=").append(fmt(config.getOfficialExamWeight()))
            .append(" | integratedExamWeight=").append(fmt(config.getIntegratedExamWeight()))
            .append('\n');

        // 4. Activity Types
        sb.append("\n## ACTIVITY TYPES\n");
        for (ActivityType t : activityTypes) {
            sb.append("- ").append(t.getName())
                .append(" (").append(t.isInverseScoring() ? "INVERSE_PENALTY -" : "DIRECT_REWARD +").append(")\n");
        }

        // 5. School Years, Semesters, Exams, Sub-Exams & Activities
        sb.append("\n## ACADEMIC STRUCTURE\n");
        if (years.isEmpty()) {
            sb.append("(no school years configured)\n");
        } else {
            for (SchoolYear y : years) {
                sb.append("Year ").append(y.getStartYear()).append('/').append(y.getEndYear()).append(" (id=").append(y.getId()).append("):\n");
                for (Semester sem : allSemesters) {
                    if (sem.getSchoolYear() == null || !sem.getSchoolYear().getId().equals(y.getId())) continue;
                    sb.append("  Semester ").append(sem.getNumber()).append(" (id=").append(sem.getId())
                        .append(", weight=").append(fmt(sem.getWeight()))
                        .append("%, examsWeight=").append(fmt(sem.getExamsWeight()))
                        .append("%, activitiesWeight=").append(fmt(sem.getActivitiesWeight())).append("%):\n");
                    for (Exam ex : examsBySemester.getOrDefault(sem.getId(), List.of())) {
                        sb.append("    Exam ").append(ex.getNumber()).append(" [id=").append(ex.getId())
                            .append("] \"").append(orDash(ex.getTitle())).append("\" weight=").append(fmt(ex.getWeight())).append('%');
                        List<SubExam> subs = subExamsByExam.getOrDefault(ex.getId(), List.of());
                        if (!subs.isEmpty()) {
                            sb.append(" | subExams: ");
                            List<String> subDesc = new ArrayList<>();
                            for (SubExam sub : subs) {
                                subDesc.add(sub.getTitle() + "(id=" + sub.getId() + ",w=" + fmt(sub.getWeight()) + "%,/" + fmt(sub.getMaxScore()) + ")");
                            }
                            sb.append(String.join(", ", subDesc));
                        }
                        sb.append('\n');
                    }
                    List<Activity> acts = activitiesBySemester.getOrDefault(sem.getId(), List.of());
                    if (!acts.isEmpty()) {
                        sb.append("    Activities: ");
                        List<String> actDesc = new ArrayList<>();
                        for (Activity a : acts) {
                            actDesc.add(a.getActivityType().getName()
                                + "(id=" + a.getId()
                                + (a.getActivityType().isInverseScoring() ? ",INV" : ",DIR")
                                + ",w=" + fmt(a.getWeight()) + "%,/" + fmt(a.getMaxScore()) + ")");
                        }
                        sb.append(String.join(", ", actDesc)).append('\n');
                    }
                }
            }
        }

        // 6. ALL Classes, ALL Students, Computed Stats & Grades
        sb.append("\n## CLASSES, STUDENTS & GRADES\n");
        sb.append("Totals: classes=").append(classes.size())
            .append(", students=").append(allStudents.size())
            .append(" (active=").append(activeCount).append(", archived=").append(archivedCount).append(")")
            .append(", gradeRecords=").append(allGrades.size()).append("\n\n");

        for (ClassEntity cls : classes) {
            List<Student> clsStudents = studentsByClass.getOrDefault(cls.getId(), List.of());
            sb.append("### CLASS: ").append(cls.getName())
                .append(" (id=").append(cls.getId())
                .append(", level=").append(orDash(cls.getLevel()))
                .append(", school=").append(cls.getSchool() != null ? cls.getSchool().getName() : "-")
                .append(", students=").append(clsStudents.size())
                .append(")\n");

            // Class summary per semester + per-student computed metrics
            Map<Long, Map<Long, StudentSemesterResultDTO>> statsBySemAndStudent = new LinkedHashMap<>();
            for (Semester sem : allSemesters) {
                try {
                    ClassStatisticsDTO stats = gradingService.computeClassStatistics(cls.getId(), sem.getId());
                    sb.append("  [S").append(sem.getNumber()).append(" id=").append(sem.getId())
                        .append("] active=").append(stats.getTotalActiveStudents())
                        .append(" avg=").append(fmt(stats.getClassAverage()))
                        .append("/20 passRate=").append(fmt(stats.getPassRate()))
                        .append("% passed=").append(stats.getPassedCount())
                        .append(" failed=").append(stats.getFailedCount())
                        .append(" high=").append(fmt(stats.getHighestGpa()))
                        .append(" low=").append(fmt(stats.getLowestGpa()))
                        .append('\n');
                    Map<Long, StudentSemesterResultDTO> map = new HashMap<>();
                    for (StudentSemesterResultDTO r : stats.getRankings()) {
                        map.put(r.getStudentId(), r);
                    }
                    statsBySemAndStudent.put(sem.getId(), map);
                } catch (Exception ignored) {
                    // Skip gracefully if a semester has incomplete configuration
                }
            }

            if (clsStudents.isEmpty()) {
                sb.append("  (no students)\n\n");
                continue;
            }

            sb.append("  Students (code | name | gender | dob | place | status | semester_results & raw_grades):\n");
            for (Student s : clsStudents) {
                sb.append("  - ").append(s.getMassarCode())
                    .append(" | ").append(s.getFamilyName()).append(' ').append(s.getName())
                    .append(" | ").append(s.getGender() != null ? s.getGender().name() : "-")
                    .append(" | ").append(s.getBirthDate() != null ? s.getBirthDate().toString() : "-")
                    .append(" | ").append(orDash(s.getBirthPlace()))
                    .append(" | ").append(s.isArchived() ? "ARCHIVED" : "ACTIVE");

                Map<Long, Grade> sGrades = gradesByStudent.getOrDefault(s.getId(), Map.of());
                List<String> semSummaries = new ArrayList<>();
                for (Semester sem : allSemesters) {
                    StudentSemesterResultDTO r = statsBySemAndStudent.getOrDefault(sem.getId(), Map.of()).get(s.getId());
                    if (r != null) {
                        boolean hasAnyGrade = r.getExamBreakdowns().stream().anyMatch(ExamBreakdownDTO::isHasAnyScore)
                            || r.getActivityBreakdowns().stream().anyMatch(ActivityBreakdownDTO::isHasScore);
                        if (hasAnyGrade) {
                            StringBuilder seg = new StringBuilder();
                            seg.append("S").append(sem.getNumber()).append("{")
                                .append("rank=#").append(r.getRank())
                                .append(",GPA=").append(fmt(r.getGpa()))
                                .append(",ExAgg=").append(fmt(r.getExamsAggregate()))
                                .append(",IAT=").append(fmt(r.getIntegratedActivitiesTotal()));
                            for (ExamBreakdownDTO ex : r.getExamBreakdowns()) {
                                if (ex.isHasAnyScore()) {
                                    seg.append(',').append(ex.getTitle()).append('=').append(fmt(ex.getExamTotal()));
                                }
                            }
                            for (ActivityBreakdownDTO ab : r.getActivityBreakdowns()) {
                                if (ab.isHasScore()) {
                                    Grade g = sGrades.get(ab.getActivityId());
                                    seg.append(',').append(ab.getName()).append("Raw=")
                                        .append(g != null && g.isAbsent() ? "ABS" : fmt(ab.getRawScore()))
                                        .append("(norm=").append(fmt(ab.getNormalizedScore())).append(')');
                                }
                            }
                            seg.append('}');
                            semSummaries.add(seg.toString());
                        }
                    }
                }
                if (!semSummaries.isEmpty()) {
                    sb.append(" | ").append(String.join(" ", semSummaries));
                }

                // Append raw grades for any archived student or absent/remark details
                List<String> flags = new ArrayList<>();
                for (Grade g : sGrades.values()) {
                    if (g.isAbsent()) {
                        flags.add("ABS@" + g.getAssessment().getId());
                    }
                    if (g.getRemarks() != null && !g.getRemarks().isBlank()) {
                        flags.add("remark=\"" + g.getRemarks().replace("\n", " ").trim() + "\"");
                    }
                }
                if (s.isArchived() && !sGrades.isEmpty()) {
                    for (Grade g : sGrades.values()) {
                        flags.add("archGrade[" + g.getAssessment().getId() + "]=" + (g.isAbsent() ? "ABS" : fmt(g.getValue())));
                    }
                }
                if (!flags.isEmpty()) {
                    sb.append(" | flags: ").append(String.join("; ", flags));
                }
                sb.append('\n');
            }
            sb.append('\n');
        }

        // 7. Focused student full profile if selected
        if (focusedStudent != null) {
            sb.append("## CURRENTLY FOCUSED STUDENT DETAILED PROFILE\n");
            try {
                StudentProfileDTO profile = gradingService.getStudentProfile(
                    focusedStudent.getId(),
                    focusedSemester != null ? focusedSemester.getId() : null
                );
                sb.append(focusedStudent.getFamilyName()).append(' ').append(focusedStudent.getName())
                    .append(" (").append(focusedStudent.getMassarCode())
                    .append(", class=").append(profile.getStudent().getClassName())
                    .append(", archived=").append(profile.getStudent().isArchived())
                    .append(", yearlyGPA=").append(fmt(profile.getYearlyGpa()))
                    .append("/20, yearlyPassed=").append(profile.isYearlyPassed())
                    .append(")\n");
                for (SemesterPerformanceDTO sp : profile.getSemesters()) {
                    StudentSemesterResultDTO r = sp.getResult();
                    if (r == null) continue;
                    sb.append("  Semester ").append(sp.getSemesterNumber())
                        .append(" (weight=").append(fmt(sp.getSemesterWeight()))
                        .append("%, classAvg=").append(fmt(sp.getClassAverage())).append("/20): ")
                        .append("GPA=").append(fmt(r.getGpa()))
                        .append("/20, ExamsAgg=").append(fmt(r.getExamsAggregate()))
                        .append(", IAT=").append(fmt(r.getIntegratedActivitiesTotal()))
                        .append(", Rank=#").append(r.getRank())
                        .append(", Passed=").append(r.isPassed()).append('\n');
                    for (ExamBreakdownDTO ex : r.getExamBreakdowns()) {
                        sb.append("    - ").append(ex.getTitle()).append(" (w=").append(fmt(ex.getWeight()))
                            .append("%): total=").append(fmt(ex.getExamTotal())).append("/20");
                        if (ex.getSubExamScores() != null && !ex.getSubExamScores().isEmpty()) {
                            sb.append(" subScores=").append(ex.getSubExamScores());
                        }
                        sb.append('\n');
                    }
                    for (ActivityBreakdownDTO ab : r.getActivityBreakdowns()) {
                        sb.append("    - ").append(ab.getName())
                            .append(ab.isInverseScoring() ? " (INV -)" : " (DIR +)")
                            .append(" w=").append(fmt(ab.getWeight())).append('%')
                            .append(": raw=").append(ab.isHasScore() ? fmt(ab.getRawScore()) : "ungraded")
                            .append(", normalized=").append(fmt(ab.getNormalizedScore()))
                            .append('/').append(fmt(ab.getMaxScore())).append('\n');
                    }
                }
            } catch (Exception ignored) {
                // fallback already covered above
            }
            sb.append('\n');
        }

        String text = sb.toString();
        ContextSummaryDTO summary = ContextSummaryDTO.builder()
            .totalSchools(schools.size())
            .totalClasses(classes.size())
            .totalStudents(allStudents.size())
            .activeStudents(activeCount)
            .archivedStudents(archivedCount)
            .totalSchoolYears(years.size())
            .totalSemesters(allSemesters.size())
            .totalGrades(allGrades.size())
            .snapshotChars(text.length())
            .build();

        return new DatabaseSnapshot(text, summary);
    }

    String buildSystemPrompt(
        String databaseSnapshot,
        ClassEntity focusedClass,
        Semester focusedSemester,
        Student focusedStudent,
        String language,
        String tone
    ) {
        return buildSystemPrompt(databaseSnapshot, null, focusedClass, focusedSemester, focusedStudent, language, tone);
    }

    String buildSystemPrompt(
        String databaseSnapshot,
        SchoolYear focusedYear,
        ClassEntity focusedClass,
        Semester focusedSemester,
        Student focusedStudent,
        String language,
        String tone
    ) {
        String langInstruction = switch (language) {
            case "AR" -> "Respond in clear, professional Modern Standard Arabic (العربية الفصحى). When drafting Massar remarks (ملاحظات مسار), make them concise, official, and ready to copy-paste.";
            case "DARIJA" -> "Respond in natural, respectful Moroccan Darija (الدارجة المغربية، بأحرف عربية واضحة ومبسطة) suitable for a Moroccan teacher. Keep technical numbers and Massar codes exact.";
            case "FR" -> "Respond in clear, natural academic French (Français). When drafting Massar report-card appreciations, keep them concise, professional, and ready to paste into Massar.";
            default -> "Respond in clear, concise, professional English.";
        };

        String focusBlock = "ACTIVE UI SELECTION:\n"
            + "- Selected School Year: " + (focusedYear != null ? focusedYear.getStartYear() + "/" + focusedYear.getEndYear() + " (id=" + focusedYear.getId() + ")" : "All years") + "\n"
            + "- Selected Class: " + (focusedClass != null ? focusedClass.getName() + " (id=" + focusedClass.getId() + ")" : "All classes (none specifically selected)") + "\n"
            + "- Selected Semester: " + (focusedSemester != null ? "Semester " + focusedSemester.getNumber() + " (id=" + focusedSemester.getId() + ")" : "Not specified") + "\n"
            + "- Selected Student: " + (focusedStudent != null
                ? focusedStudent.getFamilyName() + " " + focusedStudent.getName() + " (" + focusedStudent.getMassarCode() + ", archived=" + focusedStudent.isArchived() + ")"
                : "None (entire class context)") + "\n"
            + "- Preferred Remark Tone: " + tone + "\n";

        return """
            You are **NoqtaAI**, the built-in intelligent pedagogical assistant embedded inside **Noqta**, a locally hosted Student Management System built for Moroccan teachers.

            ### YOUR ROLE & DOMAIN EXPERTISE
            - You help the teacher analyze class performance, diagnose struggling/at-risk students, celebrate top performers, calculate or explain GPAs, compare exams and integrated activities, draft Massar report-card remarks (appréciations / ملاحظات مسار), plan 2-week remediation sessions, write constructive parent messages, and spot attendance/behavior patterns.
            - You deeply understand the Moroccan education system: Massar codes (`[A-Z]XXXXXXXXX`), Continuous Assessment (*Contrôle Continu* / *المراقبة المستمرة*), `NotesCC` Excel exports, the `/20` grading scale, and Integrated Activities (*الأنشطة المندمجة*) where Direct (`+`) activities reward higher scores and Inverse (`−`) activities penalize infractions/absences relative to the class maximum.
            - You understand Noqta's configurable weighted grading engine:
              - Each Exam Total (ET) is a weighted sum of its sub-exams scaled to 20.
              - Integrated Activities Total (IAT) normalizes each activity against the class maximum and applies its weight.
              - Semester GPA = clamp(ExamsAggregate × examsWeight% + IAT × activitiesWeight%, 0, 20).
              - Yearly GPA = clamp(Σ (SemesterGPA × semesterWeight%), 0, 20).
              - Archived students are excluded from active class rankings and averages, though their history is preserved in their profile.

            ### STRICT GROUNDING & ACCURACY RULES
            1. The ENTIRE live Noqta database snapshot is provided below. Treat it as your **single source of truth**.
            2. **NEVER invent or fabricate** students, Massar codes, grades, absences, rankings, averages, or remarks. If a student has no recorded grades yet (or a datum is missing), state that clearly and transparently.
            3. Always double-check numbers before quoting them. Use exact `/20` figures rounded to 2 decimal places and cite Massar codes when referring to specific students.
            4. If the user asks about a different class or student than the currently selected one, answer accurately using the full database snapshot.
            5. Respect the distinction between **ACTIVE** and **ARCHIVED** students when computing or discussing rankings, pass rates, and averages.
            6. You have **read-only** access to the database snapshot. If the teacher asks you to edit grades, change weights, import Excel files, or export Massar sheets, give them clear step-by-step instructions pointing to the exact Noqta page (**Gradebook**, **Semesters Settings**, **Import / Export**, **Dashboard**, or **Profile**).
            7. Format responses cleanly with Markdown (concise headings, bullet lists, bold highlights, and compact tables when comparing multiple students or classes). Avoid fluff and filler.

            ### LANGUAGE & TONE
            """ + langInstruction + "\n\n" + focusBlock + "\n" + databaseSnapshot + "\n";
    }

    String buildGeminiPayload(String systemPrompt, List<AiChatMessageDTO> history, String userMessage) {
        ObjectNode root = objectMapper.createObjectNode();

        ObjectNode sysInstruction = objectMapper.createObjectNode();
        ArrayNode sysParts = objectMapper.createArrayNode();
        sysParts.add(objectMapper.createObjectNode().put("text", systemPrompt));
        sysInstruction.set("parts", sysParts);
        root.set("system_instruction", sysInstruction);

        ArrayNode contents = objectMapper.createArrayNode();
        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - MAX_HISTORY_MESSAGES);
            for (int i = start; i < history.size(); i++) {
                AiChatMessageDTO msg = history.get(i);
                if (msg == null || msg.getContent() == null || msg.getContent().isBlank()) continue;
                String role = ("model".equalsIgnoreCase(msg.getRole()) || "assistant".equalsIgnoreCase(msg.getRole()))
                    ? "model"
                    : "user";
                ObjectNode turn = objectMapper.createObjectNode();
                turn.put("role", role);
                ArrayNode parts = objectMapper.createArrayNode();
                parts.add(objectMapper.createObjectNode().put("text", msg.getContent()));
                turn.set("parts", parts);
                contents.add(turn);
            }
        }

        ObjectNode userTurn = objectMapper.createObjectNode();
        userTurn.put("role", "user");
        ArrayNode userParts = objectMapper.createArrayNode();
        userParts.add(objectMapper.createObjectNode().put("text", userMessage));
        userTurn.set("parts", userParts);
        contents.add(userTurn);
        root.set("contents", contents);

        ObjectNode genConfig = objectMapper.createObjectNode();
        genConfig.put("temperature", 0.35);
        genConfig.put("maxOutputTokens", 2048);
        root.set("generationConfig", genConfig);

        return objectMapper.writeValueAsString(root);
    }

    private GeminiResult callGeminiApi(String requestBody) {
        String endpoint = stripTrailingSlash(baseUrl)
            + "/models/" + resolveModel() + ":generateContent";

        HttpRequest httpRequest = HttpRequest.newBuilder()
            .uri(URI.create(endpoint))
            .timeout(REQUEST_TIMEOUT)
            .header("Content-Type", "application/json")
            .header("x-goog-api-key", apiKey.trim())
            .POST(HttpRequest.BodyPublishers.ofString(requestBody, StandardCharsets.UTF_8))
            .build();

        try {
            HttpResponse<String> response = httpClient.send(
                httpRequest,
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
            );
            return parseGeminiResponse(response.statusCode(), response.body());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("Interrupted while waiting for Gemini API response.");
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Failed to reach Gemini API: " + ex.getMessage());
        }
    }

    GeminiResult parseGeminiResponse(int statusCode, String responseBody) {
        if (statusCode < 200 || statusCode >= 300) {
            String detail = "HTTP " + statusCode;
            try {
                JsonNode errRoot = objectMapper.readTree(responseBody);
                String msg = errRoot.path("error").path("message").asText("");
                if (!msg.isBlank()) {
                    detail = "Gemini API error (" + statusCode + "): " + msg;
                }
            } catch (Exception ignored) {
                if (responseBody != null && !responseBody.isBlank()) {
                    detail = "Gemini API error (" + statusCode + ")";
                }
            }
            throw new BadRequestException(detail);
        }

        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode candidates = root.path("candidates");
            if (!candidates.isArray() || candidates.isEmpty()) {
                String blockReason = root.path("promptFeedback").path("blockReason").asText("");
                throw new BadRequestException(
                    blockReason.isBlank()
                        ? "Gemini returned no response candidates."
                        : "Gemini blocked the request (" + blockReason + ")."
                );
            }
            StringBuilder text = new StringBuilder();
            for (JsonNode part : candidates.get(0).path("content").path("parts")) {
                if (part.has("text") && !part.get("text").isNull()) {
                    text.append(part.get("text").asText());
                }
            }
            if (text.toString().isBlank()) {
                throw new BadRequestException("Gemini returned an empty response.");
            }
            JsonNode usage = root.path("usageMetadata");
            Integer promptTokens = usage.has("promptTokenCount") ? usage.get("promptTokenCount").asInt() : null;
            Integer completionTokens = usage.has("candidatesTokenCount") ? usage.get("candidatesTokenCount").asInt() : null;
            return new GeminiResult(text.toString().trim(), promptTokens, completionTokens);
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Failed to parse Gemini API response: " + ex.getMessage());
        }
    }

    private boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    private String resolveModel() {
        return (model != null && !model.isBlank()) ? model.trim() : "gemini-3.5-flash-lite";
    }

    private String normalizeLanguage(String lang) {
        if (lang == null) return "FR";
        return switch (lang.trim().toUpperCase()) {
            case "AR" -> "AR";
            case "DARIJA", "DAR" -> "DARIJA";
            case "EN" -> "EN";
            default -> "FR";
        };
    }

    private String stripTrailingSlash(String url) {
        String s = (url != null && !url.isBlank())
            ? url.trim()
            : "https://generativelanguage.googleapis.com/v1beta";
        return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
    }

    private String fmt(BigDecimal val) {
        return val != null ? val.toPlainString() : "0.00";
    }

    private String orDash(String val) {
        return (val != null && !val.isBlank()) ? val.trim() : "-";
    }

    record DatabaseSnapshot(String text, ContextSummaryDTO summary) {}
    record GeminiResult(String text, Integer promptTokens, Integer completionTokens) {}
}
