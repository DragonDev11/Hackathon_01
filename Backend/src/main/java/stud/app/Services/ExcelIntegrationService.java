package stud.app.Services;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import stud.app.DataTransmissionObjects.GradingDTOs.ClassStatisticsDTO;
import stud.app.DataTransmissionObjects.GradingDTOs.StudentSemesterResultDTO;
import stud.app.Entities.*;
import stud.app.Enums.Gender;
import stud.app.Exceptions.BadRequestException;
import stud.app.Exceptions.ResourceNotFoundException;
import stud.app.Repositories.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.*;

/**
 * Integrates the Java backend with the Python Massar ExcelSystem
 * (Systems/ExcelSystem/Parser/parser.py and Exporter/exporter.py).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ExcelIntegrationService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final SchoolRepo schoolRepo;
    private final ClassEntityRepo classRepo;
    private final StudentRepo studentRepo;
    private final SemesterRepo semesterRepo;
    private final ProfessorRepo professorRepo;
    private final GradeRepo gradeRepo;
    private final GradingService gradingService;

    @Value("${studapp.excel.python:python3}")
    private String pythonExecutable;

    @Value("${studapp.excel.parser-script:../Systems/ExcelSystem/Parser/parser.py}")
    private String parserScriptPath;

    @Value("${studapp.excel.exporter-script:../Systems/ExcelSystem/Exporter/exporter.py}")
    private String exporterScriptPath;

    public JsonNode previewImport(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded Excel file is empty.");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "upload.xlsx";
        String suffix = original.contains(".") ? original.substring(original.lastIndexOf('.')) : ".xlsx";
        Path tempInput = null;
        Path tempOutput = null;
        try {
            tempInput = Files.createTempFile("studapp-import-", suffix);
            tempOutput = Files.createTempFile("studapp-parsed-", ".json");
            file.transferTo(tempInput.toFile());

            runPython(List.of(
                pythonExecutable,
                resolveScriptPath(parserScriptPath, "Systems/ExcelSystem/Parser/parser.py"),
                "--input", tempInput.toString(),
                "--output", tempOutput.toString()
            ));

            JsonNode parsed = objectMapper.readTree(Files.readString(tempOutput, StandardCharsets.UTF_8));
            if (parsed instanceof ObjectNode root && root.has("classes")) {
                int existingCount = 0;
                for (JsonNode clsNode : root.get("classes")) {
                    for (JsonNode studentNode : clsNode.path("students")) {
                        String code = studentNode.path("massarCode").asText("").trim().toUpperCase();
                        boolean exists = !code.isEmpty() && studentRepo.existsByMassarCodeIgnoreCase(code);
                        if (studentNode instanceof ObjectNode sObj) {
                            sObj.put("alreadyExists", exists);
                        }
                        if (exists) {
                            existingCount++;
                        }
                    }
                }
                root.put("existingInDatabase", existingCount);
            }
            return parsed;
        } catch (IOException ex) {
            throw new BadRequestException("Failed to parse Excel document: " + ex.getMessage());
        } finally {
            deleteQuietly(tempInput);
            deleteQuietly(tempOutput);
        }
    }

    public Map<String, Object> confirmImport(JsonNode parsedPayload) {
        if (parsedPayload == null || !parsedPayload.has("classes")) {
            throw new BadRequestException("Invalid parsed payload: missing 'classes'.");
        }
        boolean skipDuplicates = !parsedPayload.has("skipDuplicates") || parsedPayload.path("skipDuplicates").asBoolean(true);
        int createdClasses = 0;
        int importedStudents = 0;
        int updatedStudents = 0;
        int skippedDuplicates = 0;

        for (JsonNode clsNode : parsedPayload.get("classes")) {
            String className = clsNode.path("sheetName").asText("").trim();
            if (className.isEmpty()) {
                continue;
            }
            JsonNode meta = clsNode.path("metadata");
            School school = resolveOrCreateSchool(meta);

            ClassEntity classEntity = classRepo.findByNameIgnoreCase(className).orElse(null);
            if (classEntity == null) {
                classEntity = classRepo.save(ClassEntity.builder()
                    .name(className)
                    .level(textOrNull(meta, "level"))
                    .school(school)
                    .build());
                createdClasses++;
            }

            for (JsonNode studentNode : clsNode.path("students")) {
                String code = studentNode.path("massarCode").asText("").trim().toUpperCase();
                if (code.isEmpty()) {
                    skippedDuplicates++;
                    continue;
                }
                String genderStr = textOrNull(studentNode, "gender");
                Gender gender = "MALE".equalsIgnoreCase(genderStr) ? Gender.MALE
                    : ("FEMALE".equalsIgnoreCase(genderStr) ? Gender.FEMALE : null);
                String dob = textOrNull(studentNode, "birthDate");
                LocalDate birthDate = parseDateSafely(dob);
                String familyName = studentNode.path("familyName").asText("").trim();
                String firstName = studentNode.path("firstName").asText("").trim();
                String birthPlace = textOrNull(studentNode, "birthPlace");

                Student existing = studentRepo.findByMassarCodeIgnoreCase(code).orElse(null);
                if (existing != null) {
                    if (skipDuplicates) {
                        skippedDuplicates++;
                        continue;
                    }
                    if (!familyName.isEmpty()) existing.setFamilyName(familyName);
                    if (!firstName.isEmpty()) existing.setName(firstName);
                    if (gender != null) existing.setGender(gender);
                    if (birthDate != null) existing.setBirthDate(birthDate);
                    if (birthPlace != null) existing.setBirthPlace(birthPlace);
                    existing.setStudentClass(classEntity);
                    studentRepo.save(existing);
                    updatedStudents++;
                    continue;
                }

                studentRepo.save(Student.builder()
                    .massarCode(code)
                    .familyName(familyName)
                    .name(firstName)
                    .gender(gender)
                    .birthDate(birthDate)
                    .birthPlace(birthPlace)
                    .studentClass(classEntity)
                    .archived(false)
                    .build());
                importedStudents++;
            }
        }

        return Map.of(
            "createdClasses", createdClasses,
            "importedStudents", importedStudents,
            "updatedStudents", updatedStudents,
            "skippedDuplicates", skippedDuplicates
        );
    }

    @Transactional(readOnly = true)
    public byte[] exportClassNotesCC(Long classId, Long semesterId) {
        ClassEntity classEntity = classRepo.findById(classId)
            .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + classId));
        Semester semester = semesterRepo.findById(semesterId)
            .orElseThrow(() -> new ResourceNotFoundException("Semester not found: " + semesterId));
        ClassStatisticsDTO stats = gradingService.computeClassStatistics(classId, semesterId);
        List<Student> students = studentRepo.findByStudentClassIdAndArchivedFalseOrderByFamilyNameAscNameAsc(classId);

        Map<Long, StudentSemesterResultDTO> byStudent = new HashMap<>();
        for (StudentSemesterResultDTO r : stats.getRankings()) {
            byStudent.put(r.getStudentId(), r);
        }

        School school = classEntity.getSchool();
        SchoolYear year = semester.getSchoolYear();
        Professor prof = professorRepo.findAll().stream().findFirst().orElse(null);

        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("academy", school != null ? school.getAcademy() : "");
        metadata.put("province", school != null ? school.getProvince() : "");
        metadata.put("school", school != null ? school.getName() : "");
        metadata.put("level", classEntity.getLevel() != null ? classEntity.getLevel() : "");
        metadata.put("className", classEntity.getName());
        metadata.put("professorName", prof != null ? prof.getFamilyName() + " " + prof.getName() : "");
        metadata.put("subjectName", prof != null && prof.getSubject() != null ? prof.getSubject().getName() : "");
        metadata.put("semesterNumber", semester.getNumber());
        metadata.put("schoolYear", year != null ? year.getStartYear() + "/" + year.getEndYear() : "");

        Map<Long, Map<Long, Grade>> gradesByStudent = new HashMap<>();
        for (Grade g : gradeRepo.findByStudentStudentClassId(classId)) {
            gradesByStudent.computeIfAbsent(g.getStudent().getId(), k -> new HashMap<>())
                .put(g.getAssessment().getId(), g);
        }

        List<Map<String, Object>> studentRows = new ArrayList<>();
        for (Student s : students) {
            StudentSemesterResultDTO r = byStudent.get(s.getId());
            Map<Long, Grade> sGrades = gradesByStudent.getOrDefault(s.getId(), Map.of());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("massarCode", s.getMassarCode());
            row.put("familyName", s.getFamilyName());
            row.put("firstName", s.getName());
            row.put("birthDate", s.getBirthDate() != null ? s.getBirthDate().toString() : null);
            if (r != null) {
                if (r.getExamBreakdowns().size() >= 1) {
                    var ex1 = r.getExamBreakdowns().get(0);
                    if (ex1.isHasAnyScore()) {
                        row.put("exam1", ex1.getExamTotal());
                    }
                    boolean ex1Absent = ex1.isHasAnyScore() && (!ex1.getSubExamScores().isEmpty()
                        ? ex1.getSubExamScores().keySet().stream()
                            .map(sGrades::get)
                            .allMatch(g -> g != null && g.isAbsent())
                        : (sGrades.get(ex1.getExamId()) != null && sGrades.get(ex1.getExamId()).isAbsent()));
                    row.put("exam1Absent", ex1Absent);
                }
                if (r.getExamBreakdowns().size() >= 2) {
                    var ex2 = r.getExamBreakdowns().get(1);
                    if (ex2.isHasAnyScore()) {
                        row.put("exam2", ex2.getExamTotal());
                    }
                    boolean ex2Absent = ex2.isHasAnyScore() && (!ex2.getSubExamScores().isEmpty()
                        ? ex2.getSubExamScores().keySet().stream()
                            .map(sGrades::get)
                            .allMatch(g -> g != null && g.isAbsent())
                        : (sGrades.get(ex2.getExamId()) != null && sGrades.get(ex2.getExamId()).isAbsent()));
                    row.put("exam2Absent", ex2Absent);
                }
                boolean hasAnyAct = r.getActivityBreakdowns().stream().anyMatch(a -> a.isHasScore());
                if (hasAnyAct) {
                    row.put("activities", r.getIntegratedActivitiesTotal());
                }
                boolean actAbsent = hasAnyAct && !r.getActivityBreakdowns().isEmpty()
                    && r.getActivityBreakdowns().stream()
                        .map(a -> sGrades.get(a.getActivityId()))
                        .allMatch(g -> g != null && g.isAbsent());
                row.put("activitiesAbsent", actAbsent);
                String remark = sGrades.values().stream()
                    .map(Grade::getRemarks)
                    .filter(Objects::nonNull)
                    .filter(txt -> !txt.isBlank())
                    .findFirst()
                    .orElse(null);
                if (remark != null) {
                    row.put("remarks", remark);
                }
            }
            studentRows.add(row);
        }

        Map<String, Object> exportPayload = Map.of("metadata", metadata, "students", studentRows);

        Path tempJson = null;
        Path tempXlsx = null;
        try {
            tempJson = Files.createTempFile("studapp-export-", ".json");
            tempXlsx = Files.createTempFile("studapp-notescc-", ".xlsx");
            Files.writeString(tempJson, objectMapper.writeValueAsString(exportPayload), StandardCharsets.UTF_8);

            runPython(List.of(
                pythonExecutable,
                resolveScriptPath(exporterScriptPath, "Systems/ExcelSystem/Exporter/exporter.py"),
                "--input", tempJson.toString(),
                "--output", tempXlsx.toString()
            ));

            return Files.readAllBytes(tempXlsx);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to export Massar Excel document: " + ex.getMessage());
        } finally {
            deleteQuietly(tempJson);
            deleteQuietly(tempXlsx);
        }
    }

    private School resolveOrCreateSchool(JsonNode meta) {
        String schoolName = textOrNull(meta, "school");
        if (schoolName == null) {
            return null;
        }
        return schoolRepo.findByNameIgnoreCase(schoolName)
            .orElseGet(() -> schoolRepo.save(School.builder()
                .name(schoolName)
                .academy(textOrNull(meta, "academy"))
                .province(textOrNull(meta, "province"))
                .municipality(textOrNull(meta, "municipality"))
                .city(textOrNull(meta, "municipality"))
                .build()));
    }

    private String textOrNull(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        String text = node.get(field).asText("").trim();
        return text.isEmpty() ? null : text;
    }

    private void runPython(List<String> command) throws IOException {
        ProcessBuilder pb = new ProcessBuilder(command);
        pb.redirectErrorStream(true);
        Process process = pb.start();
        String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        try {
            int exit = process.waitFor();
            if (exit != 0) {
                throw new BadRequestException("ExcelSystem script failed (exit " + exit + "): " + output);
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new BadRequestException("Interrupted while running ExcelSystem script.");
        }
    }

    private String resolveScriptPath(String configured, String repoRelativeFallback) {
        Path p = Path.of(configured).toAbsolutePath().normalize();
        if (Files.isRegularFile(p)) {
            return p.toString();
        }
        Path fallback = Path.of(repoRelativeFallback).toAbsolutePath().normalize();
        if (Files.isRegularFile(fallback)) {
            return fallback.toString();
        }
        return p.toString();
    }

    private LocalDate parseDateSafely(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (Exception ignored) {
            return null;
        }
    }

    private void deleteQuietly(Path path) {
        if (path != null) {
            try {
                Files.deleteIfExists(path);
            } catch (IOException ignored) {
            }
        }
    }
}
