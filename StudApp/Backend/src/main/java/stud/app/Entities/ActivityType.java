package stud.app.Entities;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "activity_types")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class ActivityType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, unique = true, length = 100)
    private String name;

    /**
     * When true, score is normalized inversely: max(maxScore - maxScore * score / classMax, 0)
     * (used by default for Behavior, Absence, and Notebook).
     * When false, score is normalized directly: max(min(maxScore * score / classMax, maxScore), 0)
     * (used by default for Participation).
     */
    @Builder.Default
    @Column(name = "inverse_scoring", nullable = false)
    private boolean inverseScoring = false;

    @CreationTimestamp
    @Column(name = "creation_date", updatable = false)
    private LocalDateTime creationDate;

    @UpdateTimestamp
    @Column(name = "update_date")
    private LocalDateTime updateDate;

    @Builder.Default
    @OneToMany(mappedBy = "activityType")
    private List<Activity> activities = new ArrayList<>();
}
