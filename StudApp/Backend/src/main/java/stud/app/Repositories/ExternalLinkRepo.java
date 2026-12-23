package stud.app.Repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import stud.app.Entities.ExternalLink;

import java.util.List;

@Repository
public interface ExternalLinkRepo extends JpaRepository<ExternalLink, Long> {
    List<ExternalLink> findBySchoolId(Long schoolId);
}
