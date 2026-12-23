package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.Semester;

import java.util.List;

@Repository
public interface SemesterRepo extends JpaRepository<Semester, Long> {
    List<Semester> findBySchoolYearIdOrderByNumberAsc(Long schoolYearId);
    long countBySchoolYearId(Long schoolYearId);
}
