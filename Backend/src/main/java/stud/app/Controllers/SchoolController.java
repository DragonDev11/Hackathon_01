package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.SchoolDTO;
import stud.app.Entities.School;
import stud.app.Services.SchoolService;

import java.util.List;

@RestController
@RequestMapping("/api/schools")
@RequiredArgsConstructor
public class SchoolController {

    private final SchoolService schoolService;

    @GetMapping
    public List<SchoolDTO> getAll() {
        return schoolService.getAll();
    }

    @GetMapping("/{id}")
    public SchoolDTO getById(@PathVariable Long id) {
        return schoolService.getDtoEntity(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SchoolDTO create(@RequestBody SchoolDTO dto) {
        return schoolService.addEntity(School.builder()
            .name(dto.getName())
            .city(dto.getCity())
            .academy(dto.getAcademy())
            .province(dto.getProvince())
            .municipality(dto.getMunicipality())
            .build());
    }

    @PutMapping("/{id}")
    public SchoolDTO update(@PathVariable Long id, @RequestBody SchoolDTO dto) {
        return schoolService.updateEntity(id, School.builder()
            .name(dto.getName())
            .city(dto.getCity())
            .academy(dto.getAcademy())
            .province(dto.getProvince())
            .municipality(dto.getMunicipality())
            .build());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        schoolService.removeEntity(id);
    }
}
