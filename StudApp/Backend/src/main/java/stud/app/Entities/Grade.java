package stud.app.Entities;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "grades",
    uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "assessment_id"})
)
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Grade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Canonical score for this assessment:
     * - For an Exam: Exam Total (ET), computed from officialValue and integratedValue when provided.
     * - For an Activity: raw score (typically 0.00 to 5.00).
     */
    @Column(name = "value", nullable = false, precision = 5, scale = 2)
    private BigDecimal value;

    @Column(name = "official_value", precision = 5, scale = 2)
    private BigDecimal officialValue;

    @Column(name = "integrated_value", precision = 5, scale = 2)
    private BigDecimal integratedValue;

    @Builder.Default
    @Column(name = "absent", nullable = false)
    private boolean absent = false;

    @Column(name = "remarks", length = 255)
    private String remarks;

    @CreationTimestamp
    @Column(name = "creation_date", updatable = false)
    private LocalDateTime creationDate;

    @UpdateTimestamp
    @Column(name = "update_date")
    private LocalDateTime updateDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assessment_id", nullable = false)
    private Assessment assessment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;
}
