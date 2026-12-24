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
    public JsonNode previewImport(
        @RequestParam("file") MultipartFile file,
        @RequestParam(required = false) Long schoolYearId
    ) {
        return excelService.previewImport(file, schoolYearId);
    }

    @PostMapping("/import/confirm")
    public Map<String, Object> confirmImport(
        @RequestBody JsonNode parsedPayload,
        @RequestParam(required = false) Long schoolYearId
    ) {
        return excelService.confirmImport(parsedPayload, schoolYearId);
    }

    @GetMapping("/export/classes/{classId}/semesters/{semesterId}")
    public ResponseEntity<byte[]> exportClass(
        @PathVariable Long classId,
        @PathVariable Long semesterId,
        @RequestParam(required = false) Long schoolYearId
    ) {
        byte[] xlsx = excelService.exportClassNotesCC(classId, semesterId, schoolYearId);
        var classEntity = classRepo.findById(classId).orElse(null);
        var semester = semesterRepo.findById(semesterId).orElse(null);
        String yearTag = (semester != null && semester.getSchoolYear() != null)
            ? semester.getSchoolYear().getStartYear() + "-" + semester.getSchoolYear().getEndYear() + "_"
            : (classEntity != null && classEntity.getSchoolYear() != null
                ? classEntity.getSchoolYear().getStartYear() + "-" + classEntity.getSchoolYear().getEndYear() + "_"
                : "");
        String className = classEntity != null
            ? classEntity.getName().replaceAll("[^a-zA-Z0-9_-]", "_")
            : "class_" + classId;
        int semNum = semester != null ? semester.getNumber() : 1;
        String filename = "export_notesCC_" + yearTag + className + "_S" + semNum + ".xlsx";
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .body(xlsx);
    }
}
