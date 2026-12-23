package stud.app.Config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import stud.app.Entities.ActivityType;
import stud.app.Entities.GradingConfig;
import stud.app.Repositories.ActivityTypeRepo;
import stud.app.Repositories.GradingConfigRepo;

import java.util.List;

/**
 * Seeds default SRS activity types and default grading configuration on startup.
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final ActivityTypeRepo activityTypeRepo;
    private final GradingConfigRepo gradingConfigRepo;

    @Override
    public void run(String... args) {
        seedActivityTypes();
        seedDefaultGradingConfig();
    }

    private void seedActivityTypes() {
        List<ActivityType> defaults = List.of(
            ActivityType.builder().name("Participation").inverseScoring(false).build(),
            ActivityType.builder().name("Behavior").inverseScoring(true).build(),
            ActivityType.builder().name("Absence").inverseScoring(true).build(),
            ActivityType.builder().name("Notebook").inverseScoring(true).build()
        );
        for (ActivityType type : defaults) {
            if (activityTypeRepo.findByNameIgnoreCase(type.getName()).isEmpty()) {
                activityTypeRepo.save(type);
            }
        }
    }

    private void seedDefaultGradingConfig() {
        if (gradingConfigRepo.findByConfigKey(GradingConfig.DEFAULT_KEY).isEmpty()) {
            gradingConfigRepo.save(GradingConfig.builder().configKey(GradingConfig.DEFAULT_KEY).build());
        }
    }
}
