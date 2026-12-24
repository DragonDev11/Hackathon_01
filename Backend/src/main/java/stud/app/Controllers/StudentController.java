package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.StudentDTO;
import stud.app.Services.StudentService;

import java.util.List;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;

    @GetMapping
    public List<StudentDTO> list(
        @RequestParam(required = false) Long schoolYearId,
        @RequestParam(required = false) Long classId,
        @RequestParam(defaultValue = "false") boolean includeArchived,
        @RequestParam(required = false) String search
    ) {
        return studentService.listStudents(schoolYearId, classId, includeArchived, search);
    }

    @GetMapping("/{id}")
    public StudentDTO getById(@PathVariable Long id) {
        return studentService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StudentDTO create(@RequestBody StudentDTO dto) {
        return studentService.create(dto);
    }

    @PutMapping("/{id}")
    public StudentDTO update(@PathVariable Long id, @RequestBody StudentDTO dto) {
        return studentService.update(id, dto);
    }

    @PatchMapping("/{id}/archive")
    public StudentDTO archive(@PathVariable Long id, @RequestParam(defaultValue = "true") boolean archived) {
        return studentService.setArchived(id, archived);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        studentService.delete(id);
    }
}
