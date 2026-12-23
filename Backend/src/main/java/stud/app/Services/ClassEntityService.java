package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.ApiDTOs.ClassDTO;
import stud.app.Entities.ClassEntity;
import stud.app.Entities.School;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.ClassEntityRepo;
import stud.app.Repositories.SchoolRepo;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ClassEntityService {

    private final ClassEntityRepo classRepo;
    private final SchoolRepo schoolRepo;

    @Transactional(readOnly = true)
    public List<ClassDTO> getAll() {
        return classRepo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public ClassEntity findEntity(Long id) {
        return classRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + id));
    }

    public ClassDTO create(ClassDTO dto) {
        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new BadRequestException("Class name is required.");
        }
        School school = dto.getSchoolId() != null
            ? schoolRepo.findById(dto.getSchoolId())
                .orElseThrow(() -> new ResourceNotFoundException("School not found: " + dto.getSchoolId()))
            : null;
        ClassEntity entity = ClassEntity.builder()
            .name(dto.getName().trim())
            .level(dto.getLevel())
            .school(school)
            .build();
        return toDto(classRepo.save(entity));
    }

    public ClassDTO update(Long id, ClassDTO dto) {
        ClassEntity existing = findEntity(id);
        if (dto.getName() != null && !dto.getName().isBlank()) {
            existing.setName(dto.getName().trim());
        }
        existing.setLevel(dto.getLevel());
        if (dto.getSchoolId() != null) {
            School school = schoolRepo.findById(dto.getSchoolId())
                .orElseThrow(() -> new ResourceNotFoundException("School not found: " + dto.getSchoolId()));
            existing.setSchool(school);
        }
        return toDto(classRepo.save(existing));
    }

    public void delete(Long id) {
        ClassEntity existing = findEntity(id);
        int studentCount = existing.getStudents() != null ? existing.getStudents().size() : 0;
        if (studentCount > 0) {
            throw new ConflictException(
                "Cannot delete class '" + existing.getName() + "': it still has " + studentCount
                    + " student(s) (including any archived students). Move or remove them first."
            );
        }
        if (existing.getProfessors() != null && !existing.getProfessors().isEmpty()) {
            for (var prof : existing.getProfessors()) {
                prof.getClasses().remove(existing);
            }
            existing.getProfessors().clear();
        }
        classRepo.delete(existing);
    }

    public ClassDTO toDto(ClassEntity c) {
        return ClassDTO.builder()
            .id(c.getId())
            .name(c.getName())
            .level(c.getLevel())
            .schoolId(c.getSchool() != null ? c.getSchool().getId() : null)
            .schoolName(c.getSchool() != null ? c.getSchool().getName() : null)
            .studentCount(c.getStudents() != null ? (int) c.getStudents().stream().filter(s -> !s.isArchived()).count() : 0)
            .build();
    }
}
