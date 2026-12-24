package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.ApiDTOs.ClassDTO;
import stud.app.Entities.ClassEntity;
import stud.app.Entities.School;
import stud.app.Entities.SchoolYear;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.ClassEntityRepo;
import stud.app.Repositories.SchoolRepo;
import stud.app.Repositories.SchoolYearRepo;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ClassEntityService {

    private final ClassEntityRepo classRepo;
    private final SchoolRepo schoolRepo;
    private final SchoolYearRepo schoolYearRepo;

    @Transactional(readOnly = true)
    public List<ClassDTO> getAll() {
        return getAll(null);
    }

    @Transactional(readOnly = true)
    public List<ClassDTO> getAll(Long schoolYearId) {
        if (schoolYearId != null) {
            if (!schoolYearRepo.existsById(schoolYearId)) {
                throw new ResourceNotFoundException("School year not found: " + schoolYearId);
            }
            return classRepo.findBySchoolYearIdOrderByNameAsc(schoolYearId).stream()
                .map(this::toDto)
                .toList();
        }
        return classRepo.findAllByOrderBySchoolYearStartYearDescNameAsc().stream()
            .map(this::toDto)
            .toList();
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
        SchoolYear year = resolveSchoolYear(dto.getSchoolYearId());
        String trimmedName = dto.getName().trim();
        if (classRepo.existsBySchoolYearIdAndNameIgnoreCase(year.getId(), trimmedName)) {
            throw new ConflictException(
                "Class '" + trimmedName + "' already exists in school year " + year.getStartYear() + "/" + year.getEndYear() + "."
            );
        }
        School school = dto.getSchoolId() != null
            ? schoolRepo.findById(dto.getSchoolId())
                .orElseThrow(() -> new ResourceNotFoundException("School not found: " + dto.getSchoolId()))
            : null;
        ClassEntity entity = ClassEntity.builder()
            .name(trimmedName)
            .level(dto.getLevel())
            .school(school)
            .schoolYear(year)
            .build();
        return toDto(classRepo.save(entity));
    }

    public ClassDTO update(Long id, ClassDTO dto) {
        ClassEntity existing = findEntity(id);
        if (dto.getSchoolYearId() != null && existing.getSchoolYear() != null
                && !existing.getSchoolYear().getId().equals(dto.getSchoolYearId())) {
            throw new BadRequestException(
                "Cannot move class '" + existing.getName() + "' to a different school year."
            );
        }
        if (dto.getName() != null && !dto.getName().isBlank()) {
            String trimmedName = dto.getName().trim();
            if (!existing.getName().equalsIgnoreCase(trimmedName)
                    && existing.getSchoolYear() != null
                    && classRepo.existsBySchoolYearIdAndNameIgnoreCase(existing.getSchoolYear().getId(), trimmedName)) {
                throw new ConflictException(
                    "Class '" + trimmedName + "' already exists in school year "
                        + existing.getSchoolYear().getStartYear() + "/" + existing.getSchoolYear().getEndYear() + "."
                );
            }
            existing.setName(trimmedName);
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
        delete(id, null);
    }

    public void delete(Long id, Long schoolYearId) {
        ClassEntity existing = findEntity(id);
        if (schoolYearId != null && existing.getSchoolYear() != null
                && !existing.getSchoolYear().getId().equals(schoolYearId)) {
            throw new BadRequestException("Class " + id + " does not belong to school year " + schoolYearId + ".");
        }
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

    private SchoolYear resolveSchoolYear(Long schoolYearId) {
        if (schoolYearId != null) {
            return schoolYearRepo.findById(schoolYearId)
                .orElseThrow(() -> new ResourceNotFoundException("School year not found: " + schoolYearId));
        }
        return schoolYearRepo.findTopByOrderByStartYearDescEndYearDesc()
            .orElseThrow(() -> new BadRequestException("No school year exists yet. Create a school year first."));
    }

    public ClassDTO toDto(ClassEntity c) {
        SchoolYear y = c.getSchoolYear();
        return ClassDTO.builder()
            .id(c.getId())
            .name(c.getName())
            .level(c.getLevel())
            .schoolId(c.getSchool() != null ? c.getSchool().getId() : null)
            .schoolName(c.getSchool() != null ? c.getSchool().getName() : null)
            .schoolYearId(y != null ? y.getId() : null)
            .schoolYearLabel(y != null ? y.getStartYear() + "/" + y.getEndYear() : null)
            .studentCount(c.getStudents() != null ? (int) c.getStudents().stream().filter(s -> !s.isArchived()).count() : 0)
            .build();
    }
}
