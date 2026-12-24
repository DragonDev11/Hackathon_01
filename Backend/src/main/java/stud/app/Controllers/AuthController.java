package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.ApiDTOs.*;
import stud.app.Services.AuthService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @GetMapping("/status")
    public Map<String, Boolean> status() {
        return Map.of("initialized", authService.isInitialized());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/onboarding")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse onboarding(@RequestBody OnboardingRequest request) {
        return authService.completeOnboarding(request);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return response.isAuthenticated()
            ? ResponseEntity.ok(response)
            : ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
    }

    @GetMapping("/profile")
    public ProfessorProfileDTO getProfile(
        @RequestParam(required = false) Long professorId,
        @RequestParam(required = false) Long schoolYearId
    ) {
        return authService.getProfile(professorId, schoolYearId);
    }

    @PutMapping("/professors/{professorId}/profile")
    public ProfessorProfileDTO updateProfile(
        @PathVariable Long professorId,
        @RequestBody ProfessorProfileUpdateRequest request
    ) {
        return authService.updateProfile(professorId, request);
    }

    @PutMapping("/professors/{professorId}/password")
    public AuthResponse changePassword(
        @PathVariable Long professorId,
        @RequestBody PasswordChangeRequest request
    ) {
        return authService.changePassword(professorId, request);
    }

    @PutMapping("/professors/{professorId}/classes")
    public ProfessorDTO assignClasses(@PathVariable Long professorId, @RequestBody List<Long> classIds) {
        return authService.assignClasses(professorId, classIds);
    }

    @GetMapping("/subjects")
    public List<SubjectDTO> listSubjects() {
        return authService.listSubjects();
    }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    public SubjectDTO createSubject(@RequestBody Map<String, String> body) {
        return authService.createSubject(body.get("name"));
    }
}
