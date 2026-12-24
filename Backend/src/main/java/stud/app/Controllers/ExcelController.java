package stud.app.Controllers;

import tools.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import stud.app.Services.ExcelIntegrationService;

import java.util.Map;

@RestController
@RequestMapping("/api/excel")
@RequiredArgsConstructor
public class ExcelController {

    private final ExcelIntegrationService excelService;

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
        ExcelIntegrationService.ExcelExportResult result =
            excelService.exportClassNotesCCWithFilename(classId, semesterId, schoolYearId);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + result.filename() + "\"")
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .body(result.content());
    }
}
