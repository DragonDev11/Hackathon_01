package stud.app.DataTransmissionObjects;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTOs for the live Gemini AI Pedagogical Assistant endpoints.
 */
public final class AiDTOs {

    private AiDTOs() {}

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AiChatMessageDTO {
        /** Either "user" or "model" (also accepts "assistant" from clients). */
        private String role;
        private String content;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AiChatRequest {
        private Long schoolYearId;
        private Long classId;
        private Long semesterId;
        private Long studentId;
        private String language;
        private String tone;
        private String message;
        private List<AiChatMessageDTO> history;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ContextSummaryDTO {
        private int totalSchools;
        private int totalClasses;
        private int totalStudents;
        private int activeStudents;
        private int archivedStudents;
        private int totalSchoolYears;
        private int totalSemesters;
        private long totalGrades;
        private int snapshotChars;
        private Integer promptTokens;
        private Integer completionTokens;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AiChatResponse {
        private String reply;
        private String model;
        private String language;
        private Long schoolYearId;
        private String schoolYearLabel;
        private Long classId;
        private String className;
        private Long semesterId;
        private String semesterLabel;
        private Long studentId;
        private String studentName;
        private ContextSummaryDTO contextSummary;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AiStatusResponse {
        private boolean configured;
        private String model;
        private Long schoolYearId;
        private String schoolYearLabel;
        private int totalClasses;
        private int totalStudents;
        private long totalGrades;
        private int totalSemesters;
    }
}
