package stud.app.Services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import stud.app.DataTransmissionObjects.ApiDTOs.*;
import stud.app.DataTransmissionObjects.SchoolDTO;
import stud.app.Entities.*;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ConflictException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.*;
import stud.app.Security.PasswordUtil;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private static final BigDecimal HUNDRED = new BigDecimal("100.00");
    private static final BigDecimal TWENTY = new BigDecimal("20.00");

    private final ProfessorRepo professorRepo;
    private final SubjectRepo subjectRepo;
    private final SchoolRepo schoolRepo;
    private final ClassEntityRepo classRepo;
    private final SchoolYearRepo schoolYearRepo;
    private final SemesterRepo semesterRepo;
    private final ExamRepo examRepo;
    private final SubExamRepo subExamRepo;
    private final ActivityRepo activityRepo;
    private final ActivityTypeRepo activityTypeRepo;
    private final GradingConfigRepo gradingConfigRepo;
    private final ClassEntityService classService;
    private final SchoolService schoolService;
    private final SchoolYearService schoolYearService;

    @Transactional(readOnly = true)
    public boolean isInitialized() {
        return professorRepo.count() > 0;
    }

    public AuthResponse register(RegisterRequest req) {
        if (req.getUsername() == null || req.getUsername().isBlank()) {
            throw new BadRequestException("Username is required.");
        }
        if (req.getFamilyName() == null || req.getFamilyName().isBlank() || req.getName() == null || req.getName().isBlank()) {
            throw new BadRequestException("First name and family name are required.");
        }
        if (professorRepo.existsByUsernameIgnoreCase(req.getUsername().trim())) {
            throw new ConflictException("Username already exists: " + req.getUsername());
        }
        if (!professorRepo.findAll().isEmpty()) {
            throw new ConflictException("A user already exists for this database.");
        }

        String hashedPassword = PasswordUtil.hash(req.getPassword());
        Subject subject = resolveOrCreateSubject(req.getSubjectName());

        Professor prof = professorRepo.save(Professor.builder()
            .familyName(req.getFamilyName().trim())
            .name(req.getName().trim())
            .gender(req.getGender())
            .username(req.getUsername().trim())
            .password(hashedPassword)
            .subject(subject)
            .build());

        if (schoolYearRepo.count() == 0) {
            int startYear = java.time.Year.now().getValue();
            schoolYearService.createSchoolYear(startYear, startYear + 1);
        }

        return AuthResponse.builder()
            .authenticated(true)
            .message("Account initialized successfully.")
            .professor(toDto(prof))
            .build();
    }

    /**
     * Full multi-page first-time onboarding:
     * Creates Professor, Subject, School, SchoolYear, Semesters, Exams, SubExams,
     * Integrated Activities, and GradingConfig atomically.
     */
    public AuthResponse completeOnboarding(OnboardingRequest req) {
        if (req.getUsername() == null || req.getUsername().isBlank()) {
            throw new BadRequestException("Username is required.");
        }
        if (req.getFamilyName() == null || req.getFamilyName().isBlank() || req.getName() == null || req.getName().isBlank()) {
            throw new BadRequestException("Name and family name are required.");
        }
        if (professorRepo.existsByUsernameIgnoreCase(req.getUsername().trim())) {
            throw new ConflictException("Username already exists: " + req.getUsername());
        }
        if (req.getEndYear() != req.getStartYear() + 1) {
            throw new BadRequestException("School year must span consecutive years (e.g., 2025/2026).");
        }
        if (req.getSemesters() == null || req.getSemesters().size() < SchoolYearService.MIN_SEMESTERS_PER_YEAR) {
            throw new BadRequestException("At least " + SchoolYearService.MIN_SEMESTERS_PER_YEAR + " semesters are required.");
        }

        // Validate semester weights <= 100%
        BigDecimal semWeightSum = req.getSemesters().stream()
            .map(s -> safeDecimal(s.getWeight(), BigDecimal.ZERO))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (semWeightSum.compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
            throw new BadRequestException("Semester weights cannot exceed 100%.");
        }

        String hashedPassword = PasswordUtil.hash(req.getPassword());
        Subject subject = resolveOrCreateSubject(req.getSubjectName());

        if (req.getSchoolName() != null && !req.getSchoolName().isBlank()) {
            String trimmedSchool = req.getSchoolName().trim();
            schoolRepo.findByNameIgnoreCase(trimmedSchool)
                .map(existing -> {
                    existing.setAcademy(nonBlank(req.getState(), req.getAcademy(), existing.getAcademy()));
                    existing.setProvince(nonBlank(req.getProvince(), existing.getProvince(), null));
                    existing.setCity(nonBlank(req.getCity(), existing.getCity(), null));
                    existing.setMunicipality(nonBlank(req.getCity(), existing.getMunicipality(), null));
                    return schoolRepo.save(existing);
                })
                .orElseGet(() -> schoolRepo.save(School.builder()
                    .name(trimmedSchool)
                    .academy(nonBlank(req.getState(), req.getAcademy(), null))
                    .province(nonBlank(req.getProvince(), null, null))
                    .city(nonBlank(req.getCity(), null, null))
                    .municipality(nonBlank(req.getCity(), null, null))
                    .build()));
        }

        // Update passing grade config if provided
        GradingConfig config = gradingConfigRepo.findByConfigKey(GradingConfig.DEFAULT_KEY)
            .orElseGet(() -> GradingConfig.builder().configKey(GradingConfig.DEFAULT_KEY).build());
        if (req.getPassingGrade() != null) {
            config.setPassingGrade(clamp(req.getPassingGrade(), BigDecimal.ZERO, TWENTY));
        }
        if (!req.getSemesters().isEmpty()) {
            OnboardingSemesterSpec first = req.getSemesters().get(0);
            if (first.getActivitiesWeight() != null && first.getExamsWeight() != null) {
                config.setActivityWeight(clamp(first.getActivitiesWeight(), BigDecimal.ZERO, HUNDRED));
                config.setExamWeightPercent(clamp(first.getExamsWeight(), BigDecimal.ZERO, HUNDRED));
            }
        }
        gradingConfigRepo.save(config);

        SchoolYear year = schoolYearRepo.findByStartYearAndEndYear(req.getStartYear(), req.getEndYear())
            .orElseGet(() -> schoolYearRepo.save(SchoolYear.builder()
                .startYear(req.getStartYear())
                .endYear(req.getEndYear())
                .build()));

        // Only populate structure if this school year has no semesters yet
        if (semesterRepo.countBySchoolYearId(year.getId()) == 0) {
            int semNum = 1;
            for (OnboardingSemesterSpec semSpec : req.getSemesters()) {
                BigDecimal actW = safeDecimal(semSpec.getActivitiesWeight(), new BigDecimal("50.00"));
                BigDecimal exW = safeDecimal(semSpec.getExamsWeight(), new BigDecimal("50.00"));
                if (actW.add(exW).compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
                    throw new BadRequestException("Activities weight + Exams weight cannot exceed 100% for Semester " + semNum);
                }

                List<OnboardingExamSpec> examSpecs = semSpec.getExams();
                if (examSpecs == null || examSpecs.isEmpty()) {
                    throw new BadRequestException("Semester " + semNum + " must have at least 1 exam.");
                }
                BigDecimal exSum = examSpecs.stream().map(e -> safeDecimal(e.getWeight(), BigDecimal.ZERO)).reduce(BigDecimal.ZERO, BigDecimal::add);
                if (exSum.compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
                    throw new BadRequestException("Exam weights cannot exceed 100% in Semester " + semNum);
                }

                List<OnboardingActivitySpec> actSpecs = semSpec.getActivities() != null ? semSpec.getActivities() : List.of();
                BigDecimal actSum = actSpecs.stream().map(a -> safeDecimal(a.getWeight(), BigDecimal.ZERO)).reduce(BigDecimal.ZERO, BigDecimal::add);
                if (actSum.compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
                    throw new BadRequestException("Activity weights cannot exceed 100% in Semester " + semNum);
                }

                Semester semester = semesterRepo.save(Semester.builder()
                    .number(semSpec.getNumber() > 0 ? semSpec.getNumber() : semNum)
                    .weight(clamp(safeDecimal(semSpec.getWeight(), new BigDecimal("50.00")), BigDecimal.ZERO, HUNDRED))
                    .activitiesWeight(clamp(actW, BigDecimal.ZERO, HUNDRED))
                    .examsWeight(clamp(exW, BigDecimal.ZERO, HUNDRED))
                    .numExams(examSpecs.size())
                    .numActivities(actSpecs.size())
                    .schoolYear(year)
                    .build());

                int exIdx = 1;
                for (OnboardingExamSpec es : examSpecs) {
                    Exam exam = examRepo.save(Exam.builder()
                        .number(exIdx)
                        .title(nonBlank(es.getTitle(), "Exam " + exIdx, null))
                        .weight(clamp(safeDecimal(es.getWeight(), new BigDecimal("100.00")), BigDecimal.ZERO, HUNDRED))
                        .semester(semester)
                        .build());

                    List<OnboardingSubExamSpec> subSpecs = (es.getSubExams() != null && !es.getSubExams().isEmpty())
                        ? es.getSubExams()
                        : List.of(
                            new OnboardingSubExamSpec("Official Exam", new BigDecimal("50.00"), TWENTY),
                            new OnboardingSubExamSpec("Integrated Exam", new BigDecimal("50.00"), TWENTY)
                        );
                    BigDecimal subSum = subSpecs.stream().map(se -> safeDecimal(se.getWeight(), BigDecimal.ZERO)).reduce(BigDecimal.ZERO, BigDecimal::add);
                    if (subSum.compareTo(HUNDRED.add(new BigDecimal("0.01"))) > 0) {
                        throw new BadRequestException("Sub-exam weights cannot exceed 100% in " + exam.getTitle());
                    }

                    int subIdx = 1;
                    for (OnboardingSubExamSpec ss : subSpecs) {
                        subExamRepo.save(SubExam.builder()
                            .number(subIdx)
                            .title(nonBlank(ss.getTitle(), "Sub-Exam " + subIdx, null))
                            .weight(clamp(safeDecimal(ss.getWeight(), new BigDecimal("50.00")), BigDecimal.ZERO, HUNDRED))
                            .maxScore(clamp(safeDecimal(ss.getMaxScore(), TWENTY), BigDecimal.ONE, TWENTY))
                            .exam(exam)
                            .build());
                        subIdx++;
                    }
                    exIdx++;
                }

                int actIdx = 1;
                for (OnboardingActivitySpec as : actSpecs) {
                    String actName = nonBlank(as.getName(), "Activity " + actIdx, null);
                    ActivityType type = activityTypeRepo.findByNameIgnoreCase(actName)
                        .orElseGet(() -> activityTypeRepo.save(ActivityType.builder()
                            .name(actName)
                            .inverseScoring(as.isInverseScoring())
                            .build()));
                    activityRepo.save(Activity.builder()
                        .number(actIdx++)
                        .weight(clamp(safeDecimal(as.getWeight(), new BigDecimal("25.00")), BigDecimal.ZERO, HUNDRED))
                        .maxScore(clamp(safeDecimal(as.getMaxScore(), new BigDecimal("5.00")), BigDecimal.ONE, TWENTY))
                        .semester(semester)
                        .activityType(type)
                        .build());
                }
                semNum++;
            }
        }

        Professor prof = professorRepo.save(Professor.builder()
            .familyName(req.getFamilyName().trim())
            .name(req.getName().trim())
            .gender(req.getGender())
            .username(req.getUsername().trim())
            .password(hashedPassword)
            .subject(subject)
            .build());

        if (schoolYearRepo.count() == 0) {
            int startYear = java.time.Year.now().getValue();
            schoolYearService.createSchoolYear(startYear, startYear + 1);
        }

        return AuthResponse.builder()
            .authenticated(true)
            .message("Onboarding completed successfully.")
            .professor(toDto(prof))
            .build();
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        Professor prof = professorRepo.findByUsernameIgnoreCase(req.getUsername() != null ? req.getUsername().trim() : "")
            .orElse(null);
        if (prof == null || !PasswordUtil.matches(req.getPassword(), prof.getPassword())) {
            return AuthResponse.builder()
                .authenticated(false)
                .message("Invalid username or password.")
                .build();
        }
        return AuthResponse.builder()
            .authenticated(true)
            .message("Login successful.")
            .professor(toDto(prof))
            .build();
    }

    @Transactional(readOnly = true)
    public ProfessorProfileDTO getProfile(Long professorId) {
        return getProfile(professorId, null);
    }

    @Transactional(readOnly = true)
    public ProfessorProfileDTO getProfile(Long professorId, Long schoolYearId) {
        Professor prof = (professorId != null)
            ? professorRepo.findById(professorId)
                .orElseThrow(() -> new ResourceNotFoundException("Professor not found: " + professorId))
            : professorRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("No professor profile found."));

        SchoolYear activeYear = schoolYearId != null
            ? schoolYearRepo.findById(schoolYearId)
                .orElseThrow(() -> new ResourceNotFoundException("School year not found: " + schoolYearId))
            : schoolYearRepo.findTopByOrderByStartYearDescEndYearDesc().orElse(null);

        List<ClassDTO> allClasses = activeYear != null
            ? classService.getAll(activeYear.getId())
            : classService.getAll();
        SchoolDTO school = schoolRepo.findAll().stream().findFirst().map(schoolService::toDto).orElse(null);
        int totalStudents = allClasses.stream().mapToInt(ClassDTO::getStudentCount).sum();
        String currentYear = activeYear != null
            ? activeYear.getStartYear() + "/" + activeYear.getEndYear()
            : null;

        return ProfessorProfileDTO.builder()
            .professor(toDto(prof))
            .school(school)
            .classes(allClasses)
            .totalStudents(totalStudents)
            .currentSchoolYear(currentYear)
            .build();
    }

    public ProfessorProfileDTO updateProfile(Long professorId, ProfessorProfileUpdateRequest req) {
        Professor prof = professorRepo.findById(professorId)
            .orElseThrow(() -> new ResourceNotFoundException("Professor not found: " + professorId));
        if (req.getName() != null && !req.getName().isBlank()) prof.setName(req.getName().trim());
        if (req.getFamilyName() != null && !req.getFamilyName().isBlank()) prof.setFamilyName(req.getFamilyName().trim());
        if (req.getGender() != null) prof.setGender(req.getGender());
        if (req.getSubjectName() != null && !req.getSubjectName().isBlank()) {
            prof.setSubject(resolveOrCreateSubject(req.getSubjectName()));
        }
        professorRepo.save(prof);

        if (req.getSchoolName() != null && !req.getSchoolName().isBlank()) {
            School school = schoolRepo.findAll().stream().findFirst()
                .orElseGet(() -> School.builder().name(req.getSchoolName().trim()).build());
            school.setName(req.getSchoolName().trim());
            school.setAcademy(req.getAcademy());
            school.setProvince(req.getProvince());
            school.setMunicipality(req.getMunicipality());
            school.setCity(req.getCity());
            schoolRepo.save(school);
        }
        return getProfile(professorId);
    }

    public AuthResponse changePassword(Long professorId, PasswordChangeRequest req) {
        Professor prof = professorRepo.findById(professorId)
            .orElseThrow(() -> new ResourceNotFoundException("Professor not found: " + professorId));
        if (req.getCurrentPassword() == null || !PasswordUtil.matches(req.getCurrentPassword(), prof.getPassword())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        String hashed = PasswordUtil.hash(req.getNewPassword());
        prof.setPassword(hashed);
        professorRepo.save(prof);
        return AuthResponse.builder()
            .authenticated(true)
            .message("Password updated successfully.")
            .professor(toDto(prof))
            .build();
    }

    public ProfessorDTO assignClasses(Long professorId, List<Long> classIds) {
        Professor prof = professorRepo.findById(professorId)
            .orElseThrow(() -> new ResourceNotFoundException("Professor not found: " + professorId));
        List<ClassEntity> classes = classRepo.findAllById(classIds);
        prof.getClasses().clear();
        prof.getClasses().addAll(classes);
        return toDto(professorRepo.save(prof));
    }

    @Transactional(readOnly = true)
    public List<SubjectDTO> listSubjects() {
        return subjectRepo.findAll().stream()
            .map(s -> SubjectDTO.builder().id(s.getId()).name(s.getName()).build())
            .toList();
    }

    public SubjectDTO createSubject(String name) {
        Subject saved = resolveOrCreateSubject(name);
        if (saved == null) {
            throw new BadRequestException("Subject name is required.");
        }
        return SubjectDTO.builder().id(saved.getId()).name(saved.getName()).build();
    }

    private Subject resolveOrCreateSubject(String name) {
        if (name == null || name.isBlank()) {
            return null;
        }
        String trimmed = name.trim();
        return subjectRepo.findByNameIgnoreCase(trimmed)
            .orElseGet(() -> subjectRepo.save(Subject.builder().name(trimmed).build()));
    }

    private BigDecimal safeDecimal(BigDecimal value, BigDecimal fallback) {
        return value != null ? value : fallback;
    }

    private BigDecimal clamp(BigDecimal value, BigDecimal min, BigDecimal max) {
        if (value == null) return min.setScale(2, RoundingMode.HALF_UP);
        if (value.compareTo(min) < 0) return min.setScale(2, RoundingMode.HALF_UP);
        if (value.compareTo(max) > 0) return max.setScale(2, RoundingMode.HALF_UP);
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private String nonBlank(String first, String second, String third) {
        if (first != null && !first.isBlank()) return first.trim();
        if (second != null && !second.isBlank()) return second.trim();
        if (third != null && !third.isBlank()) return third.trim();
        return null;
    }

    private ProfessorDTO toDto(Professor p) {
        return ProfessorDTO.builder()
            .id(p.getId())
            .familyName(p.getFamilyName())
            .name(p.getName())
            .gender(p.getGender())
            .username(p.getUsername())
            .subjectId(p.getSubject() != null ? p.getSubject().getId() : null)
            .subjectName(p.getSubject() != null ? p.getSubject().getName() : null)
            .classIds(p.getClasses().stream().map(ClassEntity::getId).toList())
            .build();
    }
}
