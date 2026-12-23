package stud.app.Controllers;

import tools.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import stud.app.Repositories.ClassEntityRepo;
import stud.app.Repositories.SemesterRepo;
import stud.app.Services.ExcelIntegrationService;

import java.util.Map;

@RestController
@RequestMapping("/api/excel")
@RequiredArgsConstructor
public class ExcelController {

    private final ExcelIntegrationService excelService;
    private final ClassEntityRepo classRepo;
    private final SemesterRepo semesterRepo;

    @PostMapping(value = "/import/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public JsonNode previewImport(@RequestParam("file") MultipartFile file) {
        return excelService.previewImport(file);
    }

    @PostMapping("/import/confirm")
    public Map<String, Object> confirmImport(@RequestBody JsonNode parsedPayload) {
        return excelService.confirmImport(parsedPayload);
    }

    @GetMapping("/export/classes/{classId}/semesters/{semesterId}")
    public ResponseEntity<byte[]> exportClass(@PathVariable Long classId, @PathVariable Long semesterId) {
        byte[] xlsx = excelService.exportClassNotesCC(classId, semesterId);
        String className = classRepo.findById(classId).map(c -> c.getName().replaceAll("[^a-zA-Z0-9_-]", "_")).orElse("class_" + classId);
        int semNum = semesterRepo.findById(semesterId).map(s -> s.getNumber()).orElse(1);
        String filename = "export_notesCC_" + className + "_S" + semNum + ".xlsx";
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .body(xlsx);
    }
}
