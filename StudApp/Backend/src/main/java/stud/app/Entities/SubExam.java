package stud.app.Entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;

/**
 * Represents a weighted component of an Exam (e.g., Official Exam 50%, Integrated Exam 50%).
 * Extends Assessment so Grade records attach directly to each SubExam with full integrity.
 */
@Entity
@Table(name = "sub_exams")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@SuperBuilder
public class SubExam extends Assessment {

    @Column(name = "title", nullable = false, length = 100)
    private String title;

    /**
     * Percentage weight of this sub-exam within its parent Exam (0..100).
     */
    @Builder.Default
    @Column(name = "weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal weight = new BigDecimal("50.00");

    @Builder.Default
    @Column(name = "max_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal maxScore = new BigDecimal("20.00");

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;
}
