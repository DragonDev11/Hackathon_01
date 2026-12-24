package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.ClassEntity;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClassEntityRepo extends JpaRepository<ClassEntity, Long> {
    Optional<ClassEntity> findByNameIgnoreCase(String name);
    Optional<ClassEntity> findBySchoolYearIdAndNameIgnoreCase(Long schoolYearId, String name);
    boolean existsBySchoolYearIdAndNameIgnoreCase(Long schoolYearId, String name);
    List<ClassEntity> findBySchoolYearIdOrderByNameAsc(Long schoolYearId);
    List<ClassEntity> findAllByOrderBySchoolYearStartYearDescNameAsc();
    List<ClassEntity> findBySchoolId(Long schoolId);
    long countBySchoolYearId(Long schoolYearId);
}
