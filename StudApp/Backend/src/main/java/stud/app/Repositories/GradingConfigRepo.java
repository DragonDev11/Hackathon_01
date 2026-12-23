package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.GradingConfig;

import java.util.Optional;

@Repository
public interface GradingConfigRepo extends JpaRepository<GradingConfig, Long> {
    Optional<GradingConfig> findByConfigKey(String configKey);
}
