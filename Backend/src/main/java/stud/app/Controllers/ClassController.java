package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.ApiDTOs.ClassDTO;
import stud.app.Services.ClassEntityService;

import java.util.List;

@RestController
@RequestMapping("/api/classes")
@RequiredArgsConstructor
public class ClassController {

    private final ClassEntityService classService;

    @GetMapping
    public List<ClassDTO> list(@RequestParam(required = false) Long schoolYearId) {
        return classService.getAll(schoolYearId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClassDTO create(@RequestBody ClassDTO dto) {
        return classService.create(dto);
    }

    @PutMapping("/{id}")
    public ClassDTO update(@PathVariable Long id, @RequestBody ClassDTO dto) {
        return classService.update(id, dto);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @RequestParam(required = false) Long schoolYearId) {
        classService.delete(id, schoolYearId);
    }
}
