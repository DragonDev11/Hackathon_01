package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.ApiDTOs.*;
import stud.app.DataTransmissionObjects.GradingDTOs.*;
import stud.app.Entities.*;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AssessmentService {

    private static final BigDecimal HUNDRED = new BigDecimal("100.00");
    private static final BigDecimal TWENTY = new BigDecimal("20.00");

    private final SemesterRepo semesterRepo;
    private final ExamRepo examRepo;
    private final SubExamRepo subExamRepo;
    private final ActivityRepo activityRepo;
    private final ActivityTypeRepo activityTypeRepo;
    private final AssessmentRepo assessmentRepo;
    private final StudentRepo studentRepo;
    private final GradeRepo gradeRepo;
    private final GradingService gradingService;
    private final SchoolYearService schoolYearService;

    @Transactional(readOnly = true)
    public List<ExamDTO> listExams(Long semesterId) {
        return examRepo.findBySemesterIdOrderByNumberAsc(semesterId).stream()
            .map(schoolYearService::toExamDto)
            .toList();
    }

    public ExamDTO addExam(Long semesterId, String title, BigDecimal weight) {
        Semester semester = semesterRepo.findById(semesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + semesterId));
        List<Exam> exams = examRepo.findBySemesterIdOrderByNumberAsc(semesterId);
        int nextNumber = exams.isEmpty() ? 1 : exams.get(exams.size() - 1).getNumber() + 1;

        BigDecimal currentSum = exams.stream().map(Exam::getWeight).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = HUNDRED.subtract(currentSum);
        BigDecimal resolvedWeight = weight != null
            ? weight
            : (remaining.compareTo(BigDecimal.ZERO) > 0 ? remaining : BigDecimal.ZERO);
        if (currentSum.add(resolvedWeight).compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
            throw new BadRequestException("Adding this exam with weight " + resolvedWeight + "% exceeds 100%. Adjust existing exam weights first.");
        }

        Exam saved = examRepo.save(Exam.builder()
            .number(nextNumber)
            .title(title != null && !title.isBlank() ? title.trim() : "Exam " + nextNumber)
            .weight(resolvedWeight.setScale(2, RoundingMode.HALF_UP))
            .semester(semester)
            .build());

        // Create default 2 sub-exams (Official 50% + Integrated 50%)
        subExamRepo.save(SubExam.builder()
            .number(1)
            .title("Official Exam")
            .weight(new BigDecimal("50.00"))
            .maxScore(TWENTY)
            .exam(saved)
            .build());
        subExamRepo.save(SubExam.builder()
            .number(2)
            .title("Integrated Exam")
            .weight(new BigDecimal("50.00"))
            .maxScore(TWENTY)
            .exam(saved)
            .build());

        semester.setNumExams(exams.size() + 1);
        semesterRepo.save(semester);
        return schoolYearService.toExamDto(saved);
    }

    public void deleteExam(Long examId) {
        Exam exam = examRepo.findById(examId)
            .orElseThrow(() -> new ResourceNotFoundException("Exam not found: " + examId));
        Long semesterId = exam.getSemester().getId();
        long count = examRepo.countBySemesterId(semesterId);
        if (count <= SchoolYearService.MIN_EXAMS_PER_SEMESTER) {
            throw new BadRequestException("Cannot delete exam: minimum of " + SchoolYearService.MIN_EXAMS_PER_SEMESTER + " exam per semester required (SRS III.22).");
        }
        long gradeCount = schoolYearService.countGradesForExam(examId);
        if (gradeCount > 0) {
            throw new ConflictException(
                "Cannot delete " + (exam.getTitle() != null ? exam.getTitle() : "Exam " + exam.getNumber())
                    + ": it still has " + gradeCount + " recorded grade(s). Please remove those grades manually first."
            );
        }
        examRepo.delete(exam);
        Semester semester = exam.getSemester();
        semester.setNumExams((int) count - 1);
        semesterRepo.save(semester);
    }

    public SubExamDTO addSubExam(Long examId, String title, BigDecimal weight, BigDecimal maxScore) {
        Exam exam = examRepo.findById(examId)
            .orElseThrow(() -> new ResourceNotFoundException("Exam not found: " + examId));
        List<SubExam> existing = subExamRepo.findByExamIdOrderByNumberAsc(examId);
        int nextNumber = existing.isEmpty() ? 1 : existing.get(existing.size() - 1).getNumber() + 1;

        BigDecimal currentSum = existing.stream().map(SubExam::getWeight).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = HUNDRED.subtract(currentSum);
        BigDecimal resolvedWeight = weight != null
            ? weight
            : (remaining.compareTo(BigDecimal.ZERO) > 0 ? remaining : BigDecimal.ZERO);
        if (currentSum.add(resolvedWeight).compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
            throw new BadRequestException("Adding this sub-exam exceeds 100% weight for the exam. Adjust existing sub-exam weights first.");
        }
        BigDecimal resolvedMax = (maxScore != null && maxScore.compareTo(BigDecimal.ZERO) > 0) ? maxScore : TWENTY;
        if (resolvedMax.compareTo(TWENTY) > 0) {
            throw new BadRequestException("Sub-exam maxScore cannot exceed 20.");
        }

        SubExam saved = subExamRepo.save(SubExam.builder()
            .number(nextNumber)
            .title(title != null && !title.isBlank() ? title.trim() : "Sub-Exam " + nextNumber)
            .weight(resolvedWeight.setScale(2, RoundingMode.HALF_UP))
            .maxScore(resolvedMax.setScale(2, RoundingMode.HALF_UP))
            .exam(exam)
            .build());
        return schoolYearService.toSubExamDto(saved);
    }

    public void deleteSubExam(Long subExamId) {
        SubExam sub = subExamRepo.findById(subExamId)
            .orElseThrow(() -> new ResourceNotFoundException("Sub-exam not found: " + subExamId));
        long count = subExamRepo.countByExamId(sub.getExam().getId());
        if (count <= SchoolYearService.MIN_SUB_EXAMS_PER_EXAM) {
            throw new BadRequestException("Cannot delete sub-exam: each exam must have at least 1 sub-exam.");
        }
        long gradeCount = gradeRepo.countByAssessmentId(subExamId);
        if (gradeCount > 0) {
            throw new ConflictException(
                "Cannot delete sub-exam '" + sub.getTitle() + "': it still has " + gradeCount
                    + " recorded grade(s). Please remove those grades manually first."
            );
        }
        subExamRepo.delete(sub);
    }

    @Transactional(readOnly = true)
    public List<ActivityTypeDTO> listActivityTypes() {
        return activityTypeRepo.findAll().stream()
            .map(t -> ActivityTypeDTO.builder().id(t.getId()).name(t.getName()).inverseScoring(t.isInverseScoring()).build())
            .toList();
    }

    public ActivityTypeDTO createActivityType(ActivityTypeDTO dto) {
        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new BadRequestException("Activity type name is required.");
        }
        if (activityTypeRepo.findByNameIgnoreCase(dto.getName().trim()).isPresent()) {
            throw new ConflictException("Activity type already exists: " + dto.getName());
        }
        ActivityType saved = activityTypeRepo.save(ActivityType.builder()
            .name(dto.getName().trim())
            .inverseScoring(dto.isInverseScoring())
            .build());
        return ActivityTypeDTO.builder().id(saved.getId()).name(saved.getName()).inverseScoring(saved.isInverseScoring()).build();
    }

    @Transactional(readOnly = true)
    public List<ActivityDTO> listActivities(Long semesterId) {
        return activityRepo.findBySemesterIdOrderByNumberAsc(semesterId).stream()
            .map(schoolYearService::toActivityDto)
            .toList();
    }

    public ActivityDTO addActivity(Long semesterId, Long activityTypeId, BigDecimal weight, BigDecimal maxScore) {
        Semester semester = semesterRepo.findById(semesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + semesterId));
        ActivityType type = activityTypeRepo.findById(activityTypeId)
            .orElseThrow(() -> new ResourceNotFoundException("ActivityType not found: " + activityTypeId));
        List<Activity> existing = activityRepo.findBySemesterIdOrderByNumberAsc(semesterId);
        int nextNumber = existing.isEmpty() ? 1 : existing.get(existing.size() - 1).getNumber() + 1;

        BigDecimal currentSum = existing.stream().map(Activity::getWeight).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = HUNDRED.subtract(currentSum);
        BigDecimal resolvedWeight = weight != null
            ? weight
            : (remaining.compareTo(BigDecimal.ZERO) > 0 ? remaining : BigDecimal.ZERO);
        if (currentSum.add(resolvedWeight).compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
            throw new BadRequestException("Adding this activity exceeds 100% weight. Adjust existing activity weights first.");
        }
        BigDecimal resolvedMax = (maxScore != null && maxScore.compareTo(BigDecimal.ZERO) > 0) ? maxScore : new BigDecimal("5.00");
        if (resolvedMax.compareTo(TWENTY) > 0) {
            throw new BadRequestException("Activity maxScore cannot exceed 20.");
        }

        Activity saved = activityRepo.save(Activity.builder()
            .number(nextNumber)
            .weight(resolvedWeight.setScale(2, RoundingMode.HALF_UP))
            .maxScore(resolvedMax.setScale(2, RoundingMode.HALF_UP))
            .semester(semester)
            .activityType(type)
            .build());
        semester.setNumActivities(existing.size() + 1);
        semesterRepo.save(semester);
        return schoolYearService.toActivityDto(saved);
    }

    public void deleteActivity(Long activityId) {
        Activity act = activityRepo.findById(activityId)
            .orElseThrow(() -> new ResourceNotFoundException("Activity not found: " + activityId));
        long gradeCount = gradeRepo.countByAssessmentId(activityId);
        if (gradeCount > 0) {
            throw new ConflictException(
                "Cannot delete activity '" + act.getActivityType().getName() + "': it still has " + gradeCount
                    + " recorded grade(s). Please remove those grades manually first."
            );
        }
        Semester semester = act.getSemester();
        activityRepo.delete(act);
        semester.setNumActivities(activityRepo.findBySemesterIdOrderByNumberAsc(semester.getId()).size());
        semesterRepo.save(semester);
    }

    public GradeDTO upsertGrade(GradeUpsertRequest req) {
        if (req.isClear()) {
            gradeRepo.findByStudentIdAndAssessmentId(req.getStudentId(), req.getAssessmentId())
                .ifPresent(gradeRepo::delete);
            return null;
        }
        Student student = studentRepo.findById(req.getStudentId())
            .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + req.getStudentId()));
        Assessment assessment = assessmentRepo.findById(req.getAssessmentId())
            .orElseThrow(() -> new ResourceNotFoundException("Assessment not found: " + req.getAssessmentId()));
        GradingConfig config = gradingService.getActiveConfig();

        BigDecimal computedValue;
        if (req.isAbsent()) {
            computedValue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        } else if (assessment instanceof SubExam sub) {
            validateScoreRange(req.getValue(), sub.getMaxScore(), sub.getTitle());
            computedValue = req.getValue() != null ? req.getValue() : BigDecimal.ZERO;
        } else if (assessment instanceof Exam) {
            if (req.getOfficialValue() != null || req.getIntegratedValue() != null) {
                validateScoreRange(req.getOfficialValue(), TWENTY, "officialValue");
                validateScoreRange(req.getIntegratedValue(), TWENTY, "integratedValue");
                computedValue = gradingService.calculateExamTotal(req.getOfficialValue(), req.getIntegratedValue(), config);
            } else {
                validateScoreRange(req.getValue(), TWENTY, "value");
                computedValue = req.getValue() != null ? req.getValue() : BigDecimal.ZERO;
            }
        } else if (assessment instanceof Activity act) {
            validateScoreRange(req.getValue(), act.getMaxScore(), act.getActivityType().getName());
            computedValue = req.getValue() != null ? req.getValue() : BigDecimal.ZERO;
        } else {
            validateScoreRange(req.getValue(), TWENTY, "value");
            computedValue = req.getValue() != null ? req.getValue() : BigDecimal.ZERO;
        }

        Grade grade = gradeRepo.findByStudentIdAndAssessmentId(student.getId(), assessment.getId())
            .orElseGet(() -> Grade.builder().student(student).assessment(assessment).value(computedValue).build());
        grade.setValue(computedValue.setScale(2, RoundingMode.HALF_UP));
        grade.setOfficialValue(req.getOfficialValue());
        grade.setIntegratedValue(req.getIntegratedValue());
        grade.setAbsent(req.isAbsent());
        grade.setRemarks(req.getRemarks());
        return toGradeDto(gradeRepo.save(grade));
    }

    /**
     * Excel-like bulk save: persists partial or full spreadsheet changes atomically.
     * Requests with clear=true delete the grade row (leaving the cell blank).
     */
    public List<GradeDTO> saveGradesBulk(BulkGradeSaveRequest bulk) {
        if (bulk == null || bulk.getGrades() == null) {
            throw new BadRequestException("Grades list is required.");
        }
        List<GradeDTO> saved = new ArrayList<>();
        for (GradeUpsertRequest req : bulk.getGrades()) {
            GradeDTO dto = upsertGrade(req);
            if (dto != null) {
                saved.add(dto);
            }
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public List<GradeDTO> listGradesForClass(Long classId) {
        return gradeRepo.findByStudentStudentClassId(classId).stream().map(this::toGradeDto).toList();
    }

    @Transactional(readOnly = true)
    public List<GradeDTO> listGradesForStudent(Long studentId) {
        return gradeRepo.findByStudentId(studentId).stream().map(this::toGradeDto).toList();
    }

    public void deleteGrade(Long gradeId) {
        if (!gradeRepo.existsById(gradeId)) {
            throw new ResourceNotFoundException("Grade not found: " + gradeId);
        }
        gradeRepo.deleteById(gradeId);
    }

    public long deleteGradesByAssessment(Long assessmentId) {
        List<Grade> grades = gradeRepo.findByAssessmentId(assessmentId);
        gradeRepo.deleteAll(grades);
        return grades.size();
    }

    private void validateScoreRange(BigDecimal score, BigDecimal max, String field) {
        if (score == null) {
            return;
        }
        BigDecimal effectiveMax = (max != null && max.compareTo(TWENTY) <= 0) ? max : TWENTY;
        if (score.compareTo(BigDecimal.ZERO) < 0 || score.compareTo(effectiveMax) > 0) {
            throw new BadRequestException(field + " must be between 0 and " + effectiveMax + ".");
        }
    }

    private GradeDTO toGradeDto(Grade g) {
        Assessment a = g.getAssessment();
        String type;
        if (a instanceof Activity act) {
            type = act.getActivityType().getName();
        } else if (a instanceof SubExam sub) {
            type = "SUB_EXAM:" + sub.getTitle();
        } else {
            type = "EXAM";
        }
        return GradeDTO.builder()
            .id(g.getId())
            .studentId(g.getStudent().getId())
            .studentName(g.getStudent().getFamilyName() + " " + g.getStudent().getName())
            .assessmentId(a.getId())
            .assessmentType(type)
            .assessmentNumber(a.getNumber())
            .value(g.getValue())
            .officialValue(g.getOfficialValue())
            .integratedValue(g.getIntegratedValue())
            .absent(g.isAbsent())
            .remarks(g.getRemarks())
            .build();
    }
}
