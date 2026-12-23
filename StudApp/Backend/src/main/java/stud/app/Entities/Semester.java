package stud.app.Entities;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "semesters",
    uniqueConstraints = @UniqueConstraint(columnNames = {"school_year_id", "number"})
)
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Semester {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "number", nullable = false)
    private int number;

    /**
     * Percentage weight of this semester in the yearly GPA (0..100).
     */
    @Builder.Default
    @Column(name = "weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal weight = new BigDecimal("50.00");

    /**
     * Percentage weight of integrated activities in this semester's GPA (0..100).
     */
    @Builder.Default
    @Column(name = "activities_weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal activitiesWeight = new BigDecimal("50.00");

    /**
     * Percentage weight of exams in this semester's GPA (0..100).
     */
    @Builder.Default
    @Column(name = "exams_weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal examsWeight = new BigDecimal("50.00");

    @Builder.Default
    @Column(name = "num_exams", nullable = false)
    private int numExams = 1;

    @Builder.Default
    @Column(name = "num_activities", nullable = false)
    private int numActivities = 4;

    @CreationTimestamp
    @Column(name = "creation_date", updatable = false)
    private LocalDateTime creationDate;

    @UpdateTimestamp
    @Column(name = "update_date")
    private LocalDateTime updateDate;

    @Builder.Default
    @OneToMany(mappedBy = "semester", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("number ASC")
    private List<Activity> activities = new ArrayList<>();

    @Builder.Default
    @OneToMany(mappedBy = "semester", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("number ASC")
    private List<Exam> exams = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "school_year_id", nullable = false)
    private SchoolYear schoolYear;
}
