package stud.app.DataTransmissionObjects;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import stud.app.Enums.Gender;

import java.math.BigDecimal;
import java.util.List;

public final class ApiDTOs {
    private ApiDTOs() {}

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClassDTO {
        private Long id;
        private String name;
        private String level;
        private Long schoolId;
        private String schoolName;
        private Long schoolYearId;
        private String schoolYearLabel;
        private int studentCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProfessorDTO {
        private Long id;
        private String familyName;
        private String name;
        private Gender gender;
        private String username;
        private Long subjectId;
        private String subjectName;
        private List<Long> classIds;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProfessorProfileDTO {
        private ProfessorDTO professor;
        private SchoolDTO school;
        private List<ClassDTO> classes;
        private int totalStudents;
        private String currentSchoolYear;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProfessorProfileUpdateRequest {
        private String familyName;
        private String name;
        private Gender gender;
        private String subjectName;
        private String schoolName;
        private String academy;
        private String province;
        private String municipality;
        private String city;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RegisterRequest {
        private String familyName;
        private String name;
        private Gender gender;
        private String username;
        private String password;
        private String subjectName;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OnboardingSubExamSpec {
        private String title;
        private BigDecimal weight;
        private BigDecimal maxScore;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OnboardingExamSpec {
        private String title;
        private BigDecimal weight;
        private List<OnboardingSubExamSpec> subExams;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OnboardingActivitySpec {
        private String name;
        private boolean inverseScoring;
        private BigDecimal maxScore;
        private BigDecimal weight;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OnboardingSemesterSpec {
        private int number;
        private BigDecimal weight;
        private BigDecimal activitiesWeight;
        private BigDecimal examsWeight;
        private List<OnboardingExamSpec> exams;
        private List<OnboardingActivitySpec> activities;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OnboardingRequest {
        private String username;
        private String password;
        private String name;
        private String familyName;
        private Gender gender;
        private String subjectName;
        private String schoolName;
        private String academy;
        private String province;
        private String state;
        private String city;
        private int startYear;
        private int endYear;
        private BigDecimal passingGrade;
        private List<OnboardingSemesterSpec> semesters;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        private String username;
        private String password;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PasswordChangeRequest {
        private String currentPassword;
        private String newPassword;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthResponse {
        private boolean authenticated;
        private String message;
        private ProfessorDTO professor;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubExamDTO {
        private Long id;
        private int number;
        private String title;
        private BigDecimal weight;
        private BigDecimal maxScore;
        private Long examId;
        private long gradeCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExamDTO {
        private Long id;
        private int number;
        private String title;
        private BigDecimal weight;
        private Long semesterId;
        private long gradeCount;
        private List<SubExamDTO> subExams;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityDTO {
        private Long id;
        private int number;
        private Long semesterId;
        private Long activityTypeId;
        private String activityTypeName;
        private boolean inverseScoring;
        private BigDecimal weight;
        private BigDecimal maxScore;
        private long gradeCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SemesterDTO {
        private Long id;
        private int number;
        private BigDecimal weight;
        private BigDecimal activitiesWeight;
        private BigDecimal examsWeight;
        private int numExams;
        private int numActivities;
        private Long schoolYearId;
        private String schoolYearLabel;
        private long gradeCount;
        private List<ExamDTO> exams;
        private List<ActivityDTO> activities;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SchoolYearDTO {
        private Long id;
        private int startYear;
        private int endYear;
        private List<SemesterDTO> semesters;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityTypeDTO {
        private Long id;
        private String name;
        private boolean inverseScoring;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubjectDTO {
        private Long id;
        private String name;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WeightItem {
        private Long id;
        private String title;
        private BigDecimal weight;
        private BigDecimal maxScore;
        private Boolean inverseScoring;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SemesterWeightsUpdateRequest {
        private BigDecimal weight;
        private BigDecimal activitiesWeight;
        private BigDecimal examsWeight;
        private List<WeightItem> exams;
        private List<WeightItem> subExams;
        private List<WeightItem> activities;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class YearSemesterWeightsRequest {
        private List<WeightItem> semesters;
    }
}
