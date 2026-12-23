package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.ClassEntity;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClassEntityRepo extends JpaRepository<ClassEntity, Long> {
    Optional<ClassEntity> findByNameIgnoreCase(String name);
    List<ClassEntity> findBySchoolId(Long schoolId);
}
