package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.GradingDTOs.ClassStatisticsDTO;
import stud.app.DataTransmissionObjects.GradingDTOs.StudentProfileDTO;
import stud.app.Entities.GradingConfig;
import stud.app.Services.GradingService;

@RestController
@RequestMapping("/api/grading")
@RequiredArgsConstructor
public class GradingController {

    private final GradingService gradingService;

    @GetMapping("/config")
    public GradingConfig getConfig() {
        return gradingService.getActiveConfig();
    }

    @PutMapping("/config")
    public GradingConfig updateConfig(@RequestBody GradingConfig config) {
        return gradingService.updateConfig(config);
    }

    @GetMapping("/classes/{classId}/semesters/{semesterId}/statistics")
    public ClassStatisticsDTO getClassStatistics(
        @PathVariable Long classId,
        @PathVariable Long semesterId,
        @RequestParam(required = false) Long schoolYearId
    ) {
        return gradingService.computeClassStatistics(classId, semesterId, schoolYearId);
    }

    @GetMapping("/students/{studentId}/profile")
    public StudentProfileDTO getStudentProfile(
        @PathVariable Long studentId,
        @RequestParam(required = false) Long semesterId,
        @RequestParam(required = false) Long schoolYearId
    ) {
        return gradingService.getStudentProfile(studentId, semesterId, schoolYearId);
    }
}
