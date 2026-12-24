package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.StudentDTO;
import stud.app.Entities.ClassEntity;
import stud.app.Entities.SchoolYear;
import stud.app.Entities.Student;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.ClassEntityRepo;
import stud.app.Repositories.SchoolYearRepo;
import stud.app.Repositories.StudentRepo;

import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional
public class StudentService {

    private static final Pattern MASSAR_CODE_PATTERN = Pattern.compile("^[A-Z]\\d{9}$");

    private final StudentRepo studentRepo;
    private final ClassEntityRepo classRepo;
    private final SchoolYearRepo schoolYearRepo;

    @Transactional(readOnly = true)
    public List<StudentDTO> listStudents(Long classId, boolean includeArchived, String search) {
        return listStudents(null, classId, includeArchived, search);
    }

    @Transactional(readOnly = true)
    public List<StudentDTO> listStudents(Long schoolYearId, Long classId, boolean includeArchived, String search) {
        if (schoolYearId != null && !schoolYearRepo.existsById(schoolYearId)) {
            throw new ResourceNotFoundException("School year not found: " + schoolYearId);
        }
        List<Student> students;
        if (classId != null) {
            ClassEntity cls = classRepo.findById(classId)
                .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + classId));
            if (schoolYearId != null && cls.getSchoolYear() != null
                    && !cls.getSchoolYear().getId().equals(schoolYearId)) {
                throw new BadRequestException("Class " + classId + " does not belong to school year " + schoolYearId + ".");
            }
            students = includeArchived
                ? studentRepo.findByStudentClassIdOrderByFamilyNameAscNameAsc(classId)
                : studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(classId);
        } else if (schoolYearId != null) {
            students = includeArchived
                ? studentRepo.findBySchoolYearIdOrderByFamilyNameAscNameAsc(schoolYearId)
                : studentRepo.findBySchoolYearIdAndArchivedFalseOrderByFamilyNameAscNameAsc(schoolYearId);
        } else {
            students = includeArchived
                ? studentRepo.findAll()
                : studentRepo.findByArchivedFalseOrderByFamilyNameAscNameAsc();
        }
        String needle = search == null ? "" : search.trim().toLowerCase();
        return students.stream()
            .filter(s -> needle.isEmpty()
                || s.getMassarCode().toLowerCase().contains(needle)
                || s.getFamilyName().toLowerCase().contains(needle)
                || s.getName().toLowerCase().contains(needle))
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public StudentDTO getById(Long id) {
        return toDto(findEntity(id));
    }

    @Transactional(readOnly = true)
    public Student findEntity(Long id) {
        return studentRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
    }

    public StudentDTO create(StudentDTO dto) {
        String code = normalizeMassarCode(dto.getMassarCode());
        if (dto.getClassId() == null) {
            throw new BadRequestException("classId is required.");
        }
        ClassEntity classEntity = classRepo.findById(dto.getClassId())
            .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + dto.getClassId()));
        SchoolYear year = classEntity.getSchoolYear();
        if (year == null) {
            throw new BadRequestException("Target class is not linked to a school year.");
        }
        if (dto.getSchoolYearId() != null && !year.getId().equals(dto.getSchoolYearId())) {
            throw new BadRequestException("Class " + classEntity.getId() + " does not belong to school year " + dto.getSchoolYearId() + ".");
        }
        if (studentRepo.existsBySchoolYearIdAndMassarCodeIgnoreCase(year.getId(), code)) {
            throw new ConflictException(
                "Student with Massar code " + code + " already exists in school year "
                    + year.getStartYear() + "/" + year.getEndYear() + "."
            );
        }
        validateNames(dto.getFamilyName(), dto.getName());

        Student student = Student.builder()
            .massarCode(code)
            .familyName(dto.getFamilyName().trim())
            .name(dto.getName().trim())
            .gender(dto.getGender())
            .birthDate(dto.getBirthDate())
            .birthPlace(dto.getBirthPlace())
            .archived(dto.isArchived())
            .studentClass(classEntity)
            .schoolYear(year)
            .build();
        return toDto(studentRepo.save(student));
    }

    public StudentDTO update(Long id, StudentDTO dto) {
        Student existing = findEntity(id);
        SchoolYear year = existing.getSchoolYear();
        if (dto.getSchoolYearId() != null && year != null && !year.getId().equals(dto.getSchoolYearId())) {
            throw new BadRequestException("Cannot move student " + id + " across school years.");
        }
        if (dto.getMassarCode() != null) {
            String code = normalizeMassarCode(dto.getMassarCode());
            if (!existing.getMassarCode().equalsIgnoreCase(code) && year != null
                    && studentRepo.existsBySchoolYearIdAndMassarCodeIgnoreCase(year.getId(), code)) {
                throw new ConflictException(
                    "Another student already uses Massar code " + code + " in school year "
                        + year.getStartYear() + "/" + year.getEndYear() + "."
                );
            }
            existing.setMassarCode(code);
        }
        validateNames(dto.getFamilyName(), dto.getName());
        existing.setFamilyName(dto.getFamilyName().trim());
        existing.setName(dto.getName().trim());
        existing.setGender(dto.getGender());
        existing.setBirthDate(dto.getBirthDate());
        existing.setBirthPlace(dto.getBirthPlace());
        if (dto.getClassId() != null) {
            ClassEntity classEntity = classRepo.findById(dto.getClassId())
                .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + dto.getClassId()));
            if (year != null && classEntity.getSchoolYear() != null
                    && !classEntity.getSchoolYear().getId().equals(year.getId())) {
                throw new BadRequestException("Cannot move student to a class from a different school year.");
            }
            existing.setStudentClass(classEntity);
        }
        return toDto(studentRepo.save(existing));
    }

    public StudentDTO setArchived(Long id, boolean archived) {
        Student student = findEntity(id);
        student.setArchived(archived);
        return toDto(studentRepo.save(student));
    }

    public void delete(Long id) {
        if (!studentRepo.existsById(id)) {
            throw new ResourceNotFoundException("Student not found: " + id);
        }
        studentRepo.deleteById(id);
    }

    public StudentDTO toDto(Student s) {
        SchoolYear y = s.getSchoolYear() != null
            ? s.getSchoolYear()
            : (s.getStudentClass() != null ? s.getStudentClass().getSchoolYear() : null);
        return StudentDTO.builder()
            .id(s.getId())
            .massarCode(s.getMassarCode())
            .familyName(s.getFamilyName())
            .name(s.getName())
            .gender(s.getGender())
            .birthDate(s.getBirthDate())
            .birthPlace(s.getBirthPlace())
            .archived(s.isArchived())
            .classId(s.getStudentClass() != null ? s.getStudentClass().getId() : null)
            .className(s.getStudentClass() != null ? s.getStudentClass().getName() : null)
            .schoolYearId(y != null ? y.getId() : null)
            .schoolYearLabel(y != null ? y.getStartYear() + "/" + y.getEndYear() : null)
            .build();
    }

    private String normalizeMassarCode(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Massar code is required.");
        }
        String normalized = raw.trim().toUpperCase();
        if (!MASSAR_CODE_PATTERN.matcher(normalized).matches()) {
            throw new BadRequestException("Invalid Massar code format (expected [A-Z][0-9]{9}): " + raw);
        }
        return normalized;
    }

    private void validateNames(String familyName, String firstName) {
        if (familyName == null || familyName.isBlank()) {
            throw new BadRequestException("familyName is required.");
        }
        if (firstName == null || firstName.isBlank()) {
            throw new BadRequestException("name (first name) is required.");
        }
    }
}
