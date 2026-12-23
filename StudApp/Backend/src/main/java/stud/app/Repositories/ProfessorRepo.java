package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.Professor;

import java.util.Optional;

@Repository
public interface ProfessorRepo extends JpaRepository<Professor, Long> {
    Optional<Professor> findByUsernameIgnoreCase(String username);
    boolean existsByUsernameIgnoreCase(String username);
}
