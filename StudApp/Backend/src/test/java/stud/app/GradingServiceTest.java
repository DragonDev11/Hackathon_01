package stud.app;

import org.junit.jupiter.api.Test;
import stud.app.Entities.GradingConfig;
import stud.app.Entities.SubExam;
import stud.app.Services.GradingService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GradingServiceTest {

    private final GradingService gradingService = new GradingService(null, null, null, null, null, null, null, null);
    private final GradingConfig defaultConfig = GradingConfig.builder().build();

    @Test
    void examTotalDefaultsToAverageOfOfficialAndIntegrated() {
        BigDecimal et = gradingService.calculateExamTotal(
            new BigDecimal("14.00"),
            new BigDecimal("18.00"),
            defaultConfig
        );
        assertEquals(new BigDecimal("16.00"), et);
    }

    @Test
    void weightedSubExamsCalculateExactTotalAndCapAt20() {
        SubExam s1 = SubExam.builder().id(1L).title("Theory").weight(new BigDecimal("60.00")).maxScore(new BigDecimal("20.00")).build();
        SubExam s2 = SubExam.builder().id(2L).title("Practice").weight(new BigDecimal("40.00")).maxScore(new BigDecimal("10.00")).build();

        // Theory: 15/20 * 20 * 0.60 = 9.00; Practice: 8/10 * 20 * 0.40 = 6.40 => 15.40
        BigDecimal et = gradingService.calculateWeightedExamTotal(
            List.of(s1, s2),
            Map.of(1L, new BigDecimal("15.00"), 2L, new BigDecimal("8.00")),
            new BigDecimal("20.00")
        );
        assertEquals(new BigDecimal("15.40"), et);
    }

    @Test
    void directActivityNormalizesAgainstClassMax() {
        BigDecimal score = gradingService.calculateDirectActivityScore(
            new BigDecimal("4.00"),
            new BigDecimal("5.00"),
            new BigDecimal("5.00")
        );
        assertEquals(new BigDecimal("4.00"), score);

        BigDecimal zeroMax = gradingService.calculateDirectActivityScore(
            new BigDecimal("3.00"),
            BigDecimal.ZERO,
            new BigDecimal("5.00")
        );
        assertEquals(new BigDecimal("0.00"), zeroMax);
    }

    @Test
    void inverseActivityNormalizesAgainstClassMax() {
        BigDecimal score = gradingService.calculateInverseActivityScore(
            new BigDecimal("1.00"),
            new BigDecimal("5.00"),
            new BigDecimal("5.00")
        );
        assertEquals(new BigDecimal("4.00"), score);

        BigDecimal maxPenalty = gradingService.calculateInverseActivityScore(
            new BigDecimal("5.00"),
            new BigDecimal("5.00"),
            new BigDecimal("5.00")
        );
        assertEquals(new BigDecimal("0.00"), maxPenalty);
    }

    @Test
    void weightedSemesterGpaAndYearlyGpaNeverExceed20() {
        BigDecimal gpa = gradingService.calculateWeightedSemesterGpa(
            new BigDecimal("18.00"),
            new BigDecimal("14.00"),
            new BigDecimal("60.00"),
            new BigDecimal("40.00"),
            new BigDecimal("20.00")
        );
        assertEquals(new BigDecimal("16.40"), gpa);

        BigDecimal clamped = gradingService.calculateWeightedSemesterGpa(
            new BigDecimal("25.00"),
            new BigDecimal("25.00"),
            new BigDecimal("50.00"),
            new BigDecimal("50.00"),
            new BigDecimal("20.00")
        );
        assertTrue(clamped.compareTo(new BigDecimal("20.00")) <= 0);

        BigDecimal yearly = gradingService.calculateYearlyGpa(
            List.of(new BigDecimal("16.00"), new BigDecimal("12.00")),
            List.of(new BigDecimal("40.00"), new BigDecimal("60.00")),
            new BigDecimal("20.00")
        );
        assertEquals(new BigDecimal("13.60"), yearly);
    }

    @Test
    void legacySrsGpaClampsTo20() {
        // (2 * 16 + 14 + 10) / 3 = 18.67
        BigDecimal gpa = gradingService.calculateSemesterGpa(
            new BigDecimal("16.00"),
            List.of(new BigDecimal("14.00"), new BigDecimal("10.00")),
            defaultConfig
        );
        assertEquals(new BigDecimal("18.67"), gpa);

        BigDecimal maxClamped = gradingService.calculateSemesterGpa(
            new BigDecimal("20.00"),
            List.of(new BigDecimal("20.00")),
            defaultConfig
        );
        assertEquals(new BigDecimal("20.00"), maxClamped);
    }
}
