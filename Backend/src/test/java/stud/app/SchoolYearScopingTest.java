package stud.app;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import stud.app.Controllers.AiController;
import stud.app.Controllers.ClassController;
import stud.app.Controllers.GradingController;
import stud.app.DataTransmissionObjects.AiDTOs.AiStatusResponse;
import stud.app.DataTransmissionObjects.ApiDTOs.*;
import stud.app.DataTransmissionObjects.GradingDTOs.*;
import stud.app.DataTransmissionObjects.StudentDTO;
import stud.app.Entities.*;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.GlobalExceptionHandler;
import stud.app.Repositories.*;
import stud.app.Services.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class SchoolYearScopingTest {

    @Mock private SchoolYearRepo schoolYearRepo;
    @Mock private SemesterRepo semesterRepo;
    @Mock private ExamRepo examRepo;
    @Mock private SubExamRepo subExamRepo;
    @Mock private ActivityRepo activityRepo;
    @Mock private ActivityTypeRepo activityTypeRepo;
    @Mock private AssessmentRepo assessmentRepo;
    @Mock private ClassEntityRepo classRepo;
    @Mock private SchoolRepo schoolRepo;
    @Mock private StudentRepo studentRepo;
    @Mock private GradeRepo gradeRepo;
    @Mock private GradingConfigRepo gradingConfigRepo;
    @Mock private ProfessorRepo professorRepo;

    private SchoolYear year2526;
    private SchoolYear year2627;
    private SchoolYear emptyYear2728;
    private ClassEntity classA;
    private ClassEntity classB;
    private Semester sem2526;
    private Semester sem2627;
    private Exam exam2526;
    private Exam exam2627;
    private SubExam sub2526;
    private SubExam sub2627;
    private Student studentA;
    private Student studentB;
    private GradingConfig defaultConfig;

    private ClassEntityService classService;
    private StudentService studentService;
    private GradingService gradingService;
    private SchoolYearService schoolYearService;
    private AssessmentService assessmentService;
    private GeminiAiService geminiAiService;

    @BeforeEach
    void setUp() {
        year2526 = SchoolYear.builder().id(1L).startYear(2025).endYear(2026).build();
        year2627 = SchoolYear.builder().id(2L).startYear(2026).endYear(2027).build();
        emptyYear2728 = SchoolYear.builder().id(3L).startYear(2027).endYear(2028).build();

        classA = ClassEntity.builder().id(10L).name("3APIC-1").schoolYear(year2526).build();
        classB = ClassEntity.builder().id(20L).name("3APIC-1").schoolYear(year2627).build();

        sem2526 = Semester.builder()
            .id(100L).number(1).weight(new BigDecimal("100.00"))
            .examsWeight(new BigDecimal("100.00")).activitiesWeight(BigDecimal.ZERO)
            .schoolYear(year2526).build();
        sem2627 = Semester.builder()
            .id(200L).number(1).weight(new BigDecimal("100.00"))
            .examsWeight(new BigDecimal("100.00")).activitiesWeight(BigDecimal.ZERO)
            .schoolYear(year2627).build();

        exam2526 = Exam.builder().id(1000L).number(1).title("Exam 1").weight(new BigDecimal("100.00")).semester(sem2526).build();
        exam2627 = Exam.builder().id(2000L).number(1).title("Exam 1").weight(new BigDecimal("100.00")).semester(sem2627).build();

        sub2526 = SubExam.builder().id(1001L).number(1).title("Official").weight(new BigDecimal("100.00")).maxScore(new BigDecimal("20.00")).exam(exam2526).build();
        sub2627 = SubExam.builder().id(2001L).number(1).title("Official").weight(new BigDecimal("100.00")).maxScore(new BigDecimal("20.00")).exam(exam2627).build();

        // Same Massar code across two different school years is allowed
        studentA = Student.builder()
            .id(501L).massarCode("M123456789").familyName("Alami").name("Sara")
            .studentClass(classA).schoolYear(year2526).archived(false).build();
        studentB = Student.builder()
            .id(502L).massarCode("M123456789").familyName("Alami").name("Sara")
            .studentClass(classB).schoolYear(year2627).archived(false).build();

        defaultConfig = GradingConfig.builder()
            .passingGrade(new BigDecimal("10.00"))
            .examMaxScore(new BigDecimal("20.00"))
            .examWeightPercent(new BigDecimal("100.00"))
            .activityWeight(BigDecimal.ZERO)
            .build();

        classService = new ClassEntityService(classRepo, schoolRepo, schoolYearRepo);
        studentService = new StudentService(studentRepo, classRepo, schoolYearRepo);
        gradingService = new GradingService(
            gradingConfigRepo, classRepo, semesterRepo, studentRepo,
            examRepo, subExamRepo, activityRepo, gradeRepo
        );
        schoolYearService = new SchoolYearService(
            schoolYearRepo, semesterRepo, examRepo, subExamRepo,
            activityRepo, activityTypeRepo, gradeRepo
        );
        assessmentService = new AssessmentService(
            semesterRepo, examRepo, subExamRepo, activityRepo, activityTypeRepo,
            assessmentRepo, studentRepo, classRepo, schoolYearRepo, gradeRepo,
            gradingService, schoolYearService
        );
        geminiAiService = new GeminiAiService(
            professorRepo, schoolRepo, classRepo, studentRepo, schoolYearRepo,
            semesterRepo, examRepo, subExamRepo, activityTypeRepo, activityRepo,
            gradeRepo, gradingService
        );
    }

    @Test
    void classesAreStrictlyScopedAndEmptyYearReturnsEmptyList() {
        when(schoolYearRepo.existsById(1L)).thenReturn(true);
        when(schoolYearRepo.existsById(3L)).thenReturn(true);
        when(classRepo.findBySchoolYearIdOrderByNameAsc(1L)).thenReturn(List.of(classA));
        when(classRepo.findBySchoolYearIdOrderByNameAsc(3L)).thenReturn(List.of());

        List<ClassDTO> y1 = classService.getAll(1L);
        List<ClassDTO> empty = classService.getAll(3L);

        assertEquals(1, y1.size());
        assertEquals(10L, y1.get(0).getId());
        assertEquals("2025/2026", y1.get(0).getSchoolYearLabel());
        assertTrue(empty.isEmpty());
    }

    @Test
    void classCrossYearUpdateAndDeleteAreRejected() {
        when(classRepo.findById(10L)).thenReturn(Optional.of(classA));

        assertThrows(BadRequestException.class, () ->
            classService.update(10L, ClassDTO.builder().name("3APIC-1").schoolYearId(2L).build())
        );
        assertThrows(BadRequestException.class, () -> classService.delete(10L, 2L));
    }

    @Test
    void sameMassarCodeAllowedInDifferentYearsAndCrossYearMoveRejected() {
        when(classRepo.findById(20L)).thenReturn(Optional.of(classB));
        when(studentRepo.existsBySchoolYearIdAndMassarCodeIgnoreCase(2L, "M123456789")).thenReturn(false);
        when(studentRepo.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));

        StudentDTO created = studentService.create(StudentDTO.builder()
            .massarCode("M123456789").familyName("Alami").name("Sara")
            .classId(20L).schoolYearId(2L).build());
        assertEquals(2L, created.getSchoolYearId());

        // Mismatched class & schoolYearId on create
        assertThrows(BadRequestException.class, () ->
            studentService.create(StudentDTO.builder()
                .massarCode("M999999999").familyName("Test").name("User")
                .classId(20L).schoolYearId(1L).build())
        );

        // Moving student from year 1 to class in year 2
        when(studentRepo.findById(501L)).thenReturn(Optional.of(studentA));
        assertThrows(BadRequestException.class, () ->
            studentService.update(501L, StudentDTO.builder().classId(20L).build())
        );
    }

    @Test
    void statisticsAreStrictlyIsolatedAcrossSchoolYears() {
        when(classRepo.findById(10L)).thenReturn(Optional.of(classA));
        when(classRepo.findById(20L)).thenReturn(Optional.of(classB));
        when(semesterRepo.findById(100L)).thenReturn(Optional.of(sem2526));
        when(semesterRepo.findById(200L)).thenReturn(Optional.of(sem2627));
        when(gradingConfigRepo.findByConfigKey(GradingConfig.DEFAULT_KEY)).thenReturn(Optional.of(defaultConfig));

        when(examRepo.findBySemesterIdOrderByNumberAsc(100L)).thenReturn(List.of(exam2526));
        when(subExamRepo.findByExamIdOrderByNumberAsc(1000L)).thenReturn(List.of(sub2526));
        when(activityRepo.findBySemesterIdOrderByNumberAsc(100L)).thenReturn(List.of());
        when(studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(10L)).thenReturn(List.of(studentA));
        Grade gradeFail = Grade.builder().id(1L).student(studentA).assessment(sub2526).value(new BigDecimal("6.00")).absent(false).build();
        when(gradeRepo.findByStudentStudentClassIdAndAssessmentIdIn(eq(10L), eq(List.of(1000L, 1001L))))
            .thenReturn(List.of(gradeFail));

        when(examRepo.findBySemesterIdOrderByNumberAsc(200L)).thenReturn(List.of(exam2627));
        when(subExamRepo.findByExamIdOrderByNumberAsc(2000L)).thenReturn(List.of(sub2627));
        when(activityRepo.findBySemesterIdOrderByNumberAsc(200L)).thenReturn(List.of());
        when(studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(20L)).thenReturn(List.of(studentB));
        Grade gradePass = Grade.builder().id(2L).student(studentB).assessment(sub2627).value(new BigDecimal("16.00")).absent(false).build();
        when(gradeRepo.findByStudentStudentClassIdAndAssessmentIdIn(eq(20L), eq(List.of(2000L, 2001L))))
            .thenReturn(List.of(gradePass));

        ClassStatisticsDTO stats2526 = gradingService.computeClassStatistics(10L, 100L, 1L);
        ClassStatisticsDTO stats2627 = gradingService.computeClassStatistics(20L, 200L, 2L);

        assertEquals(new BigDecimal("6.00"), stats2526.getClassAverage());
        assertEquals(new BigDecimal("0.00"), stats2526.getPassRate());
        assertEquals(1, stats2526.getFailedCount());
        assertEquals("2025/2026", stats2526.getSchoolYearLabel());

        assertEquals(new BigDecimal("16.00"), stats2627.getClassAverage());
        assertEquals(new BigDecimal("100.00"), stats2627.getPassRate());
        assertEquals(0, stats2627.getFailedCount());
        assertEquals("2026/2027", stats2627.getSchoolYearLabel());

        // Cross-year stats mismatch rejected
        assertThrows(BadRequestException.class, () -> gradingService.computeClassStatistics(10L, 200L, 1L));
        assertThrows(BadRequestException.class, () -> gradingService.computeClassStatistics(10L, 100L, 2L));
    }

    @Test
    void gradeAndStructureCrossYearMutationsAreRejected() {
        when(studentRepo.findById(501L)).thenReturn(Optional.of(studentA));
        when(assessmentRepo.findById(2001L)).thenReturn(Optional.of(sub2627));

        assertThrows(BadRequestException.class, () ->
            assessmentService.upsertGrade(GradeUpsertRequest.builder()
                .schoolYearId(1L).studentId(501L).assessmentId(2001L)
                .value(new BigDecimal("12.00")).build())
        );

        when(classRepo.findById(10L)).thenReturn(Optional.of(classA));
        when(schoolYearRepo.existsById(2L)).thenReturn(true);
        assertThrows(BadRequestException.class, () ->
            assessmentService.listGradesForClass(10L, 2L, null)
        );

        when(semesterRepo.findById(100L)).thenReturn(Optional.of(sem2526));
        when(subExamRepo.findById(2001L)).thenReturn(Optional.of(sub2627));
        SemesterWeightsUpdateRequest req = new SemesterWeightsUpdateRequest();
        WeightItem wi = new WeightItem();
        wi.setId(2001L);
        wi.setWeight(new BigDecimal("50.00"));
        req.setSubExams(List.of(wi));
        assertThrows(BadRequestException.class, () ->
            schoolYearService.updateSemesterStructure(100L, req)
        );
    }

    @Test
    void aiSnapshotIsStrictlyScopedToSelectedYear() throws Exception {
        Student studentOtherYear = Student.builder()
            .id(999L).massarCode("Z999999999").familyName("OtherYear").name("LeakCheck")
            .studentClass(classB).schoolYear(year2627).archived(false).build();
        when(professorRepo.findAll()).thenReturn(List.of());
        when(schoolRepo.findAll()).thenReturn(List.of());
        when(gradingConfigRepo.findByConfigKey(GradingConfig.DEFAULT_KEY)).thenReturn(Optional.of(defaultConfig));
        when(semesterRepo.findBySchoolYearIdOrderByNumberAsc(1L)).thenReturn(List.of(sem2526));
        when(activityTypeRepo.findAll()).thenReturn(List.of());
        when(classRepo.findBySchoolYearIdOrderByNameAsc(1L)).thenReturn(List.of(classA));
        when(studentRepo.findBySchoolYearIdOrderByFamilyNameAscNameAsc(1L)).thenReturn(List.of(studentA));
        when(gradeRepo.findByStudentSchoolYearId(1L)).thenReturn(List.of());
        when(examRepo.findBySemesterIdOrderByNumberAsc(100L)).thenReturn(List.of(exam2526));
        when(subExamRepo.findByExamIdOrderByNumberAsc(1000L)).thenReturn(List.of(sub2526));
        when(activityRepo.findBySemesterIdOrderByNumberAsc(100L)).thenReturn(List.of());

        var m = GeminiAiService.class.getDeclaredMethod(
            "buildDatabaseSnapshot",
            SchoolYear.class, ClassEntity.class, Semester.class, Student.class
        );
        m.setAccessible(true);
        Object snapshot = m.invoke(geminiAiService, year2526, classA, sem2526, null);
        var textMethod = snapshot.getClass().getDeclaredMethod("text");
        textMethod.setAccessible(true);
        String text = (String) textMethod.invoke(snapshot);

        assertTrue(text.contains("2025/2026"));
        assertTrue(text.contains("Alami Sara"));
        assertFalse(text.contains("2026/2027"));
        assertFalse(text.contains(studentOtherYear.getFamilyName()));
    }

    @Test
    void mockMvcEnforcesSchoolYearValidationAndReturnsHttp400OnMismatch() throws Exception {
        when(schoolYearRepo.existsById(1L)).thenReturn(true);
        when(classRepo.findBySchoolYearIdOrderByNameAsc(1L)).thenReturn(List.of(classA));
        when(classRepo.findById(10L)).thenReturn(Optional.of(classA));
        when(semesterRepo.findById(200L)).thenReturn(Optional.of(sem2627));
        when(schoolYearRepo.findById(1L)).thenReturn(Optional.of(year2526));
        when(classRepo.countBySchoolYearId(1L)).thenReturn(1L);
        when(studentRepo.countBySchoolYearId(1L)).thenReturn(1L);
        when(gradeRepo.countByStudentSchoolYearId(1L)).thenReturn(0L);
        when(semesterRepo.countBySchoolYearId(1L)).thenReturn(1L);

        MockMvc mvc = MockMvcBuilders
            .standaloneSetup(
                new ClassController(classService),
                new GradingController(gradingService),
                new AiController(geminiAiService)
            )
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

        mvc.perform(get("/api/classes").param("schoolYearId", "1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].schoolYearId").value(1))
            .andExpect(jsonPath("$[0].schoolYearLabel").value("2025/2026"));

        mvc.perform(get("/api/grading/classes/10/semesters/200/statistics").param("schoolYearId", "1"))
            .andExpect(status().isBadRequest());

        mvc.perform(get("/api/ai/status").param("schoolYearId", "1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.schoolYearId").value(1))
            .andExpect(jsonPath("$.schoolYearLabel").value("2025/2026"))
            .andExpect(jsonPath("$.totalClasses").value(1))
            .andExpect(jsonPath("$.totalStudents").value(1));
    }
}
