package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.ApiDTOs.*;
import stud.app.DataTransmissionObjects.GradingDTOs.BulkGradeSaveRequest;
import stud.app.DataTransmissionObjects.GradingDTOs.GradeDTO;
import stud.app.DataTransmissionObjects.GradingDTOs.GradeUpsertRequest;
import stud.app.Services.AssessmentService;
import stud.app.Services.SchoolYearService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/academic")
@RequiredArgsConstructor
public class AcademicController {

    private final SchoolYearService schoolYearService;
    private final AssessmentService assessmentService;

    @GetMapping("/years")
    public List<SchoolYearDTO> listYears() {
        return schoolYearService.getAll();
    }

    @PostMapping("/years")
    @ResponseStatus(HttpStatus.CREATED)
    public SchoolYearDTO createYear(@RequestParam int startYear, @RequestParam int endYear) {
        return schoolYearService.createSchoolYear(startYear, endYear);
    }

    @PutMapping("/years/{yearId}/semester-weights")
    public SchoolYearDTO updateSemesterWeights(
        @PathVariable Long yearId,
        @RequestBody YearSemesterWeightsRequest request
    ) {
        return schoolYearService.updateSemesterWeights(yearId, request);
    }

    @PostMapping("/years/{yearId}/semesters")
    @ResponseStatus(HttpStatus.CREATED)
    public SemesterDTO addSemester(@PathVariable Long yearId) {
        return schoolYearService.addSemester(yearId);
    }

    @GetMapping("/years/{yearId}/semesters")
    public List<SemesterDTO> listSemestersForYear(@PathVariable Long yearId) {
        return schoolYearService.getSemestersForYear(yearId);
    }

    @PutMapping("/semesters/{semesterId}/structure")
    public SemesterDTO updateSemesterStructure(
        @PathVariable Long semesterId,
        @RequestBody SemesterWeightsUpdateRequest request
    ) {
        return schoolYearService.updateSemesterStructure(semesterId, request);
    }

    @DeleteMapping("/semesters/{semesterId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSemester(@PathVariable Long semesterId) {
        schoolYearService.deleteSemester(semesterId);
    }

    @GetMapping("/semesters/{semesterId}/exams")
    public List<ExamDTO> listExams(@PathVariable Long semesterId) {
        return assessmentService.listExams(semesterId);
    }

    @PostMapping("/semesters/{semesterId}/exams")
    @ResponseStatus(HttpStatus.CREATED)
    public ExamDTO addExam(
        @PathVariable Long semesterId,
        @RequestParam(required = false) String title,
        @RequestParam(required = false) BigDecimal weight
    ) {
        return assessmentService.addExam(semesterId, title, weight);
    }

    @DeleteMapping("/exams/{examId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExam(@PathVariable Long examId) {
        assessmentService.deleteExam(examId);
    }

    @PostMapping("/exams/{examId}/sub-exams")
    @ResponseStatus(HttpStatus.CREATED)
    public SubExamDTO addSubExam(
        @PathVariable Long examId,
        @RequestParam(required = false) String title,
        @RequestParam(required = false) BigDecimal weight,
        @RequestParam(required = false) BigDecimal maxScore
    ) {
        return assessmentService.addSubExam(examId, title, weight, maxScore);
    }

    @DeleteMapping("/sub-exams/{subExamId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSubExam(@PathVariable Long subExamId) {
        assessmentService.deleteSubExam(subExamId);
    }

    @GetMapping("/activity-types")
    public List<ActivityTypeDTO> listActivityTypes() {
        return assessmentService.listActivityTypes();
    }

    @PostMapping("/activity-types")
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityTypeDTO createActivityType(@RequestBody ActivityTypeDTO dto) {
        return assessmentService.createActivityType(dto);
    }

    @GetMapping("/semesters/{semesterId}/activities")
    public List<ActivityDTO> listActivities(@PathVariable Long semesterId) {
        return assessmentService.listActivities(semesterId);
    }

    @PostMapping("/semesters/{semesterId}/activities")
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityDTO addActivity(
        @PathVariable Long semesterId,
        @RequestParam Long activityTypeId,
        @RequestParam(required = false) BigDecimal weight,
        @RequestParam(required = false) BigDecimal maxScore
    ) {
        return assessmentService.addActivity(semesterId, activityTypeId, weight, maxScore);
    }

    @DeleteMapping("/activities/{activityId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteActivity(@PathVariable Long activityId) {
        assessmentService.deleteActivity(activityId);
    }

    @GetMapping("/classes/{classId}/grades")
    public List<GradeDTO> listGradesForClass(
        @PathVariable Long classId,
        @RequestParam(required = false) Long schoolYearId,
        @RequestParam(required = false) Long semesterId
    ) {
        return assessmentService.listGradesForClass(classId, schoolYearId, semesterId);
    }

    @GetMapping("/students/{studentId}/grades")
    public List<GradeDTO> listGradesForStudent(
        @PathVariable Long studentId,
        @RequestParam(required = false) Long schoolYearId,
        @RequestParam(required = false) Long semesterId
    ) {
        return assessmentService.listGradesForStudent(studentId, schoolYearId, semesterId);
    }

    @PutMapping("/grades")
    public GradeDTO upsertGrade(@RequestBody GradeUpsertRequest req) {
        return assessmentService.upsertGrade(req);
    }

    @PutMapping("/grades/bulk")
    public List<GradeDTO> saveGradesBulk(@RequestBody BulkGradeSaveRequest req) {
        return assessmentService.saveGradesBulk(req);
    }

    @DeleteMapping("/grades/{gradeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGrade(@PathVariable Long gradeId) {
        assessmentService.deleteGrade(gradeId);
    }

    @DeleteMapping("/assessments/{assessmentId}/grades")
    public Map<String, Long> clearGradesForAssessment(@PathVariable Long assessmentId) {
        return Map.of("deleted", assessmentService.deleteGradesByAssessment(assessmentId));
    }
}
