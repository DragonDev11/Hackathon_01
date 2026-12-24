package stud.app;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import stud.app.Controllers.ExcelController;
import stud.app.Entities.*;
import stud.app.Exceptions.GlobalExceptionHandler;
import stud.app.Repositories.*;
import stud.app.Services.ExcelIntegrationService;
import stud.app.Services.GradingService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class ExcelExportTest {

    @Mock private SchoolRepo schoolRepo;
    @Mock private SchoolYearRepo schoolYearRepo;
    @Mock private ClassEntityRepo classRepo;
    @Mock private StudentRepo studentRepo;
    @Mock private SemesterRepo semesterRepo;
    @Mock private ExamRepo examRepo;
    @Mock private SubExamRepo subExamRepo;
    @Mock private ActivityRepo activityRepo;
    @Mock private ProfessorRepo professorRepo;
    @Mock private GradeRepo gradeRepo;
    @Mock private GradingConfigRepo gradingConfigRepo;

    private ExcelIntegrationService excelService;
    private SchoolYear year;
    private School school;
    private ClassEntity classEntity;
    private Semester semester;
    private Exam exam1;
    private SubExam sub1;
    private Student student1;
    private Student student2;
    private GradingConfig config;

    @BeforeEach
    void setUp() {
        GradingService gradingService = new GradingService(
            gradingConfigRepo, classRepo, semesterRepo, studentRepo,
            examRepo, subExamRepo, activityRepo, gradeRepo
        );
        excelService = new ExcelIntegrationService(
            schoolRepo, schoolYearRepo, classRepo, studentRepo, semesterRepo,
            examRepo, subExamRepo, activityRepo, professorRepo, gradeRepo, gradingService
        );
        ReflectionTestUtils.setField(excelService, "pythonExecutable", "python3");
        ReflectionTestUtils.setField(excelService, "exporterScriptPath", "../Systems/ExcelSystem/Exporter/exporter.py");

        year = SchoolYear.builder().id(1L).startYear(2025).endYear(2026).build();
        school = School.builder().id(1L).name("College Test").academy("Rabat-Sale-Kenitra").province("Rabat").build();
        classEntity = ClassEntity.builder().id(10L).name("3APIC-1").level("3APIC").school(school).schoolYear(year).build();
        semester = Semester.builder()
            .id(100L).number(1).weight(new BigDecimal("50.00"))
            .examsWeight(new BigDecimal("50.00")).activitiesWeight(new BigDecimal("50.00"))
            .schoolYear(year).build();
        exam1 = Exam.builder().id(1000L).number(1).title("Exam 1").weight(new BigDecimal("100.00")).semester(semester).build();
        sub1 = SubExam.builder().id(1001L).number(1).title("Official").weight(new BigDecimal("100.00")).maxScore(new BigDecimal("20.00")).exam(exam1).build();
        student1 = Student.builder()
            .id(501L).massarCode("M123456789").familyName("Alami").name("Sara")
            .birthDate(LocalDate.of(2011, 5, 14)).studentClass(classEntity).schoolYear(year).archived(false).build();
        student2 = Student.builder()
            .id(502L).massarCode("M987654321").familyName("Bennani").name("Youssef")
            .birthDate(LocalDate.of(2011, 9, 2)).studentClass(classEntity).schoolYear(year).archived(false).build();
        config = GradingConfig.builder()
            .passingGrade(new BigDecimal("10.00"))
            .examMaxScore(new BigDecimal("20.00"))
            .examWeightPercent(new BigDecimal("50.00"))
            .activityWeight(new BigDecimal("50.00"))
            .build();
    }

    @Test
    void exportEndpointReturnsValidXlsxAndFilenameWithoutControllerRepoAccess() throws Exception {
        Grade grade1 = Grade.builder()
            .id(1L).student(student1).assessment(sub1).value(new BigDecimal("15.50"))
            .absent(false).remarks("Good progress").build();

        when(classRepo.findById(10L)).thenReturn(Optional.of(classEntity));
        when(semesterRepo.findById(100L)).thenReturn(Optional.of(semester));
        when(gradingConfigRepo.findByConfigKey(GradingConfig.DEFAULT_KEY)).thenReturn(Optional.of(config));
        when(studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(10L))
            .thenReturn(List.of(student1, student2));
        when(examRepo.findBySemesterIdOrderByNumberAsc(100L)).thenReturn(List.of(exam1));
        when(subExamRepo.findByExamIdOrderByNumberAsc(1000L)).thenReturn(List.of(sub1));
        when(activityRepo.findBySemesterIdOrderByNumberAsc(100L)).thenReturn(List.of());
        when(gradeRepo.findByStudentStudentClassIdAndAssessmentIdIn(eq(10L), eq(List.of(1000L, 1001L))))
            .thenReturn(List.of(grade1));
        when(professorRepo.findAll()).thenReturn(List.of(
            Professor.builder().id(1L).familyName("Idrissi").name("Karim").password("hash")
                .subject(Subject.builder().id(1L).name("Mathematics").build()).build()
        ));

        MockMvc mvc = MockMvcBuilders
            .standaloneSetup(new ExcelController(excelService))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

        byte[] body = mvc.perform(get("/api/excel/export/classes/10/semesters/100").param("schoolYearId", "1"))
            .andExpect(status().isOk())
            .andExpect(header().string(
                HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"export_notesCC_2025-2026_3APIC-1_S1.xlsx\""
            ))
            .andExpect(content().contentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .andReturn()
            .getResponse()
            .getContentAsByteArray();

        assertTrue(body.length > 0, "Exported XLSX should not be empty");
        // XLSX files are ZIP archives starting with PK\x03\x04
        assertEquals((byte) 'P', body[0]);
        assertEquals((byte) 'K', body[1]);
        assertEquals((byte) 3, body[2]);
        assertEquals((byte) 4, body[3]);
    }
}
