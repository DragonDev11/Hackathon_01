package stud.app.Entities;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Stores configurable grading formula defaults (SRS III.18 + weighted extensions).
 * All calculated scores are clamped to [0, examMaxScore] (default [0, 20.00]).
 */
@Entity
@Table(name = "grading_configs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GradingConfig {

    public static final String DEFAULT_KEY = "DEFAULT";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Builder.Default
    @Column(name = "config_key", nullable = false, unique = true, length = 50)
    private String configKey = DEFAULT_KEY;

    @Builder.Default
    @Column(name = "activity_weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal activityWeight = new BigDecimal("50.00");

    @Builder.Default
    @Column(name = "exam_weight_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal examWeightPercent = new BigDecimal("50.00");

    @Builder.Default
    @Column(name = "activity_max_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal activityMaxScore = new BigDecimal("5.00");

    @Builder.Default
    @Column(name = "exam_max_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal examMaxScore = new BigDecimal("20.00");

    @Builder.Default
    @Column(name = "official_exam_weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal officialExamWeight = new BigDecimal("0.50");

    @Builder.Default
    @Column(name = "integrated_exam_weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal integratedExamWeight = new BigDecimal("0.50");

    @Builder.Default
    @Column(name = "passing_grade", nullable = false, precision = 5, scale = 2)
    private BigDecimal passingGrade = new BigDecimal("10.00");

    @UpdateTimestamp
    @Column(name = "update_date")
    private LocalDateTime updateDate;
}
