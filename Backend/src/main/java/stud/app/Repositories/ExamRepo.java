package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.Exam;

import java.util.List;

@Repository
public interface ExamRepo extends JpaRepository<Exam, Long> {
    List<Exam> findBySemesterIdOrderByNumberAsc(Long semesterId);
    long countBySemesterId(Long semesterId);
}
