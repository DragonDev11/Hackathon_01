package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.SchoolDTO;
import stud.app.Entities.School;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.SchoolRepo;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SchoolService {

    private final SchoolRepo repo;

    @Transactional(readOnly = true)
    public List<SchoolDTO> getAll() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public School getEntity(Long id) {
        return repo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("School not found: " + id));
    }

    @Transactional(readOnly = true)
    public SchoolDTO getDtoEntity(Long id) {
        return toDto(getEntity(id));
    }

    public SchoolDTO addEntity(School school) {
        if (school.getName() == null || school.getName().isBlank()) {
            throw new BadRequestException("School name is required.");
        }
        String trimmed = school.getName().trim();
        if (repo.findByNameIgnoreCase(trimmed).isPresent()) {
            throw new ConflictException("School already exists: " + trimmed);
        }
        school.setName(trimmed);
        return toDto(repo.save(school));
    }

    public SchoolDTO updateEntity(Long id, School incoming) {
        School existing = getEntity(id);
        if (incoming.getName() == null || incoming.getName().isBlank()) {
            throw new BadRequestException("School name is required.");
        }
        String trimmed = incoming.getName().trim();
        if (!existing.getName().equalsIgnoreCase(trimmed) && repo.findByNameIgnoreCase(trimmed).isPresent()) {
            throw new ConflictException("Another school already uses name: " + trimmed);
        }
        existing.setName(trimmed);
        existing.setCity(incoming.getCity());
        existing.setAcademy(incoming.getAcademy());
        existing.setProvince(incoming.getProvince());
        existing.setMunicipality(incoming.getMunicipality());
        return toDto(repo.save(existing));
    }

    public void removeEntity(Long id) {
        School existing = getEntity(id);
        int classCount = existing.getClasses() != null ? existing.getClasses().size() : 0;
        if (classCount > 0) {
            throw new ConflictException(
                "Cannot delete school '" + existing.getName() + "': it still has " + classCount
                    + " linked class(es). Reassign or remove them first."
            );
        }
        repo.delete(existing);
    }

    public SchoolDTO toDto(School s) {
        return SchoolDTO.builder()
            .id(s.getId())
            .name(s.getName())
            .city(s.getCity())
            .academy(s.getAcademy())
            .province(s.getProvince())
            .municipality(s.getMunicipality())
            .creationDate(s.getCreationDate())
            .updateDate(s.getUpdateDate())
            .numClasses(s.getClasses() != null ? s.getClasses().size() : 0)
            .numLinks(s.getLinks() != null ? s.getLinks().size() : 0)
            .build();
    }
}
