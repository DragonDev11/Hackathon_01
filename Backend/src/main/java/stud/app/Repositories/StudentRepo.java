package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.Student;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepo extends JpaRepository<Student, Long> {
    Optional<Student> findByMassarCodeIgnoreCase(String massarCode);
    Optional<Student> findBySchoolYearIdAndMassarCodeIgnoreCase(Long schoolYearId, String massarCode);
    boolean existsByMassarCodeIgnoreCase(String massarCode);
    boolean existsBySchoolYearIdAndMassarCodeIgnoreCase(Long schoolYearId, String massarCode);
    List<Student> findByStudentClassIdOrderByFamilyNameAscNameAsc(Long classId);
    List<Student> findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(Long classId);
    List<Student> findBySchoolYearIdOrderByFamilyNameAscNameAsc(Long schoolYearId);
    List<Student> findBySchoolYearIdAndArchivedFalseOrderByFamilyNameAscNameAsc(Long schoolYearId);
    List<Student> findByArchivedFalseOrderByFamilyNameAscNameAsc();
    long countBySchoolYearId(Long schoolYearId);
}
