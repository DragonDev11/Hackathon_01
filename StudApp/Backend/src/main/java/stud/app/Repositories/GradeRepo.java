package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.Grade;

import java.util.List;
import java.util.Optional;

@Repository
public interface GradeRepo extends JpaRepository<Grade, Long> {
    Optional<Grade> findByStudentIdAndAssessmentId(Long studentId, Long assessmentId);
    List<Grade> findByStudentId(Long studentId);
    List<Grade> findByAssessmentId(Long assessmentId);
    List<Grade> findByStudentStudentClassId(Long classId);
    long countByAssessmentId(Long assessmentId);
    long countByAssessmentIdIn(List<Long> assessmentIds);
}
