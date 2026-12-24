package stud.app.DataTransmissionObjects;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public final class GradingDTOs {
    private GradingDTOs() {}

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExamBreakdownDTO {
        private Long examId;
        private int examNumber;
        private String title;
        private BigDecimal weight;
        private BigDecimal examTotal;
        private Map<Long, BigDecimal> subExamScores;
        private boolean hasAnyScore;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityBreakdownDTO {
        private Long activityId;
        private String name;
        private boolean inverseScoring;
        private BigDecimal maxScore;
        private BigDecimal weight;
        private BigDecimal rawScore;
        private BigDecimal normalizedScore;
        private boolean hasScore;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentSemesterResultDTO {
        private Long studentId;
        private String massarCode;
        private String fullName;
        private String familyName;
        private String firstName;
        private List<BigDecimal> examTotals;
        private List<ExamBreakdownDTO> examBreakdowns;
        private Map<String, BigDecimal> normalizedActivities;
        private List<ActivityBreakdownDTO> activityBreakdowns;
        private BigDecimal examsAggregate;
        private BigDecimal integratedActivitiesTotal;
        private BigDecimal gpa;
        private BigDecimal yearlyGpa;
        private Integer rank;
        private boolean passed;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClassStatisticsDTO {
        private Long schoolYearId;
        private String schoolYearLabel;
        private Long classId;
        private String className;
        private Long semesterId;
        private int semesterNumber;
        private int totalActiveStudents;
        private int passedCount;
        private int failedCount;
        private BigDecimal passRate;
        private BigDecimal classAverage;
        private BigDecimal highestGpa;
        private BigDecimal lowestGpa;
        private BigDecimal activitiesWeight;
        private BigDecimal examsWeight;
        private List<StudentSemesterResultDTO> topStudents;
        private List<StudentSemesterResultDTO> strugglingStudents;
        private List<StudentSemesterResultDTO> rankings;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GradeUpsertRequest {
        private Long schoolYearId;
        private Long studentId;
        private Long assessmentId;
        private BigDecimal value;
        private BigDecimal officialValue;
        private BigDecimal integratedValue;
        private boolean absent;
        private String remarks;
        private boolean clear;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BulkGradeSaveRequest {
        private Long schoolYearId;
        private List<GradeUpsertRequest> grades;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GradeDTO {
        private Long id;
        private Long studentId;
        private String studentName;
        private Long assessmentId;
        private String assessmentType;
        private int assessmentNumber;
        private BigDecimal value;
        private BigDecimal officialValue;
        private BigDecimal integratedValue;
        private boolean absent;
        private String remarks;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SemesterPerformanceDTO {
        private Long semesterId;
        private int semesterNumber;
        private BigDecimal semesterWeight;
        private BigDecimal classAverage;
        private StudentSemesterResultDTO result;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentProfileDTO {
        private Long schoolYearId;
        private String schoolYearLabel;
        private StudentDTO student;
        private Long currentSemesterId;
        private SemesterPerformanceDTO currentSemester;
        private List<SemesterPerformanceDTO> semesters;
        private BigDecimal yearlyGpa;
        private boolean yearlyPassed;
    }
}
