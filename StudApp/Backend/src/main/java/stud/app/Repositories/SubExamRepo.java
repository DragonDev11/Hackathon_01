package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.SubExam;

import java.util.List;

@Repository
public interface SubExamRepo extends JpaRepository<SubExam, Long> {
    List<SubExam> findByExamIdOrderByNumberAsc(Long examId);
    long countByExamId(Long examId);
}
