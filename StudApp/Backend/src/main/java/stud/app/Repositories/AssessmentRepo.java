package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.Assessment;

@Repository
public interface AssessmentRepo extends JpaRepository<Assessment, Long> {
}
