package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.School;

import java.util.Optional;

@Repository
public interface SchoolRepo extends JpaRepository<School, Long> {
    Optional<School> findByNameIgnoreCase(String name);
}
