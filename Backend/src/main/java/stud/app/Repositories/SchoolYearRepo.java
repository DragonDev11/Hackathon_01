package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.SchoolYear;

import java.util.List;
import java.util.Optional;

@Repository
public interface SchoolYearRepo extends JpaRepository<SchoolYear, Long> {
    Optional<SchoolYear> findByStartYearAndEndYear(int startYear, int endYear);
    List<SchoolYear> findAllByOrderByStartYearDescEndYearDesc();
    Optional<SchoolYear> findTopByOrderByStartYearDescEndYearDesc();
}
