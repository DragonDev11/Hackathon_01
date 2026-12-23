package stud.app.Entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "exams")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@SuperBuilder
public class Exam extends Assessment {

    @Column(name = "title", length = 100)
    private String title;

    /**
     * Percentage weight of this exam among all exams in the same semester (0..100).
     */
    @Builder.Default
    @Column(name = "weight", nullable = false, precision = 5, scale = 2)
    private BigDecimal weight = new BigDecimal("100.00");

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "semester_id", nullable = false)
    private Semester semester;

    @Builder.Default
    @OneToMany(mappedBy = "exam", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("number ASC")
    private List<SubExam> subExams = new ArrayList<>();
}
