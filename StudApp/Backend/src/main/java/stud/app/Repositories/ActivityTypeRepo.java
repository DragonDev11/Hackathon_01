package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.ActivityType;

import java.util.Optional;

@Repository
public interface ActivityTypeRepo extends JpaRepository<ActivityType, Long> {
    Optional<ActivityType> findByNameIgnoreCase(String name);
}
