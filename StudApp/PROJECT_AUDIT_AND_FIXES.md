# StudApp — Audit, Conflict Resolution, and Fixes Report

**Date:** 2026-12-23  
**Workspace:** `StudApp`

This document records every conflict, mistake, incomplete file, and missing file identified across the SRS documents, UML diagrams, backend, frontend, and Python Excel subsystem, along with every fix and new file created.

---

## 1. Authoritative Architecture Decisions

Per project owner clarifications, the following stack is authoritative and resolves all conflicting references:

| Layer | Authoritative Choice | Superseded / Conflicting Reference |
| --- | --- | --- |
| Frontend | **React** (Vite) in `Frontend/` | Aligned across SRS CO-2 and code |
| Backend | **Spring Boot + Java 21** in `Backend/` | Removed redundant `spring-boot-starter-webflux` |
| Database | **PostgreSQL** (`org.postgresql:postgresql`) | SRS CO-3, Architecture Diagram, and `pom.xml` previously specified **H2** |
| Grading System | **Java** inside `Backend/` (`GradingService`, using `BigDecimal`) | SRS p.7 note specified **C++**; `Systems/GradingSystem/` was empty |
| Excel Import | **Python** parser (`Systems/ExcelSystem/Parser/parser.py`) reading `ListEleve*.xlsx` | `parser.py` was pointed at `export_notesCC_3APIC-1_0033.xlsx` |
| Excel Export | **Python** exporter (`Systems/ExcelSystem/Exporter/exporter.py`) producing Massar-compatible `NotesCC` `.xlsx` | `Systems/ExcelSystem/Exporter/` was completely empty |

---

## 2. Conflicts Identified & Resolved

| # | Area | Conflict | Resolution |
| --- | --- | --- | --- |
| 1 | Database | SRS (p.3, CO-3), `System Architecture Diagram.png`, and `Backend/pom.xml` all used **H2** instead of **PostgreSQL**. | Replaced `spring-boot-h2console` and `com.h2database:h2` with `org.postgresql:postgresql` in `Backend/pom.xml`; configured PostgreSQL datasource in `application.properties`; created reference DDL in `Backend/src/main/resources/db/schema.sql`. |
| 2 | Grading Language | SRS (p.7) stated grading would be coded in **C++**; `Systems/GradingSystem/` was empty. | Implemented pure Java `GradingService` in `Backend/` with `BigDecimal` precision. Added `Systems/GradingSystem/README.md` noting it is superseded. |
| 3 | Web Stack | `Backend/pom.xml` included both `spring-boot-starter-webflux` and `spring-boot-starter-webmvc` (and both test starters). | Removed `webflux` starters; kept Servlet/Spring MVC (`webmvc`), matching the REST Controller Layer + blocking JPA architecture. |
| 4 | Excel Input vs Output | `parser.py` called `parse_file("export_notesCC_3APIC-1_0033.xlsx", "classes.txt", "STUDENT", 18, 2)` and `classes.txt` contained `NotesCC`. | Fixed `parser.py` to default to `ListEleve_20240408.xlsx`, updated `classes.txt` with all 9 real class sheet names (`3APIC-1`..`3APIC-8`, `3ASCPMBA-1`), and implemented Massar `NotesCC` export in `Exporter/exporter.py`. |
| 5 | Assessment ↔ Grade Cardinality | Both `Class Diagram.png` (`Grade 1 --- 1 Assessment`) and code (`@OneToOne` on `Assessment` and `Grade`) prevented multiple students from having grades for the same assessment. | Changed to `Assessment 1 --- 0..* Grade` (`@ManyToOne` on `Grade` with unique constraint `(student_id, assessment_id)`). |
| 6 | Exams per Semester | `Class Diagram.png` shows `Exam 2..n --- 1 Semester`, while SRS III.21–22 specifies default & minimum = **1**. | Enforced SRS rule (`MIN_EXAMS_PER_SEMESTER = 1`, `MIN_SEMESTERS_PER_YEAR = 2`) in `SchoolYearService` and `AssessmentService`. |
| 7 | Professor ↔ Class Cardinality | `Class Diagram.png` shows `Class 1..n --- 1 Professor`; code used bidirectional `@ManyToMany` with **both** sides owning (creating duplicate join tables). | Kept extensible `@ManyToMany`, fixed owning side on `Professor` with explicit join table `professor_classes`, and set `mappedBy = "classes"` on `ClassEntity`. |
| 8 | Professor ↔ Subject Cardinality | `Class Diagram.png` shows `Professor 1 --- 1 Subject`; code used `@ManyToOne`. | Kept `@ManyToOne` (allows multiple teachers per subject if expanded later) with explicit `@JoinColumn(name = "subject_id")`. |
| 9 | Student Archiving | SRS III.7 requires archiving students (preserving history while excluding them from calculations), but `Student` entity had no `archived` flag. | Added `archived` boolean column to `Student` and filtered archived students out of active grading and statistics. |
| 10 | Security / Passwords | SRS III.1 & IV.1 require login and hashed passwords (≥8 chars, upper, lower, digit, special char); `Professor.password` stored plaintext with no auth endpoints. | Added `PasswordUtil` (policy check + salted PBKDF2-HMAC-SHA256 hashing using JDK stdlib) and `AuthService` / `AuthController`. |
| 11 | Folder Naming | User prompt referenced `Ressources/` for SRS documents; SRS `.odt`/`.pdf` actually live in `Documents/`, while `Ressources/` contains Excel reference files (including two `.xlsm` macro workbooks and two LibreOffice `.~lock.*#` files). | Documented here without moving original source documents. |
| 12 | Duplicate Excel Files | `ListEleve_20240408.xlsx` matches identically across `Ressources/` and `Parser/` (`bda0baee...`). `export_notesCC_3APIC-1_0033.xlsx` differs in MD5 (`c48fb6...` vs `bfc066...`) though it has **0 cell value differences** (likely re-save metadata). | Noted here; originals left untouched. |
| 13 | SRS Section VII ("AI Instructions") | `Documents/Software Requirements Specification.pdf` p.9 contains a note prohibiting AI code/diagram generation, conflicting with the user's explicit request to fix/create files. | Flagged transparently here as requested review context while executing the user's direct instructions. |

---

## 3. Bugs & Incomplete Code Fixed

### Backend (`Backend/`)
- **`pom.xml`**: Removed H2, `spring-boot-h2console`, and `webflux` starters; added `org.postgresql:postgresql`.
- **Missing `.mvn/wrapper/maven-wrapper.properties`**: `./mvnw` failed immediately with `No such file or directory`. Created `Backend/.mvn/wrapper/maven-wrapper.properties`.
- **`application.properties`**: Only had `spring.application.name=app`. Added PostgreSQL datasource config (env-overridable), JPA settings, multipart limits, Python `ExcelSystem` script paths, and CORS origins.
- **Entities (`stud.app.Entities.*`)**:
  - `Assessment.java`: Fixed wrong `@Table(name = "students")` → `@Table(name = "assessments")`; added `@Inheritance(strategy = InheritanceType.JOINED)`; renamed `Number` → `number`; added `@CreationTimestamp`; replaced `@OneToOne` with `@OneToMany(mappedBy = "assessment")`; switched to `@SuperBuilder`; removed unused imports.
  - `Exam.java`: Fixed wrong `@Table(name = "students")` → `@Table(name = "exams")`; switched to `@SuperBuilder`; removed unused imports.
  - `Activity.java`: Removed dangerous `CascadeType.ALL` on `activityType` (deleting an activity would cascade-delete the shared `ActivityType`); added constructors and `@SuperBuilder`.
  - `ActivityType.java`: Added `inverseScoring` boolean (supports SRS direct vs. inverse normalization) and `@Builder.Default`; cleaned unused imports.
  - `ClassEntity.java`: **Critical fix** — replaced `org.springframework.data.annotation.Id` with `jakarta.persistence.Id`; removed dangerous `CascadeType.ALL` on `school`; fixed `@ManyToMany(mappedBy = "classes")`; added optional `level` metadata field for Massar round-trip; added `@Builder` and column annotations.
  - `Grade.java`: Replaced `@OneToOne` with `@ManyToOne` (`assessment_id`); added unique constraint `(student_id, assessment_id)`; set `precision = 5, scale = 2` on `value`; added `officialValue`, `integratedValue`, `absent` (Massar `التغيب`), and `remarks` (Massar `ملاحظات الأستاذ`).
  - `Student.java`: Added `archived` boolean (SRS III.7) and `@Builder.Default` on `grades`; cleaned unused imports.
  - `Professor.java`: Added unique constraint on `username`, non-null `password`, `@JoinTable(name = "professor_classes")`, `@JoinColumn(name = "subject_id")`, and `@Builder.Default`.
  - `School.java`: Added optional Massar metadata fields (`academy`, `province`, `municipality`), cascade on `links`, and `@Builder.Default`.
  - `SchoolYear.java`: Renamed snake_case `start_year`/`end_year` → `startYear`/`endYear`; added unique constraint and `@Builder.Default`.
  - `Semester.java`: Renamed `num_exams`/`num_activities` → `numExams`/`numActivities`; added defaults (`1` exam, `4` activities), unique constraint, and `@Builder.Default`.
  - `ExternalLink.java` & `Subject.java`: Cleaned unused imports; added `@JoinColumn(name = "school_id")` and `@Builder.Default`.
- **DTO Package Typo**: Renamed `stud.app.DataTransimissionObjects` → `stud.app.DataTransmissionObjects` and completed `SchoolDTO` fields.
- **Repositories (`stud.app.Repositories.*`)**: Removed leftover unused copy-paste imports (`Activity`, `ActivityType`) across 12 repositories and added query methods needed by services.
- **Services**:
  - `ActivityService.java`: Made `getAll()` `public`; replaced `@NoArgsConstructor` + `@AllArgsConstructor` + `@Data` (which risked null `repo` injection) with `@RequiredArgsConstructor` and `private final`; fixed broken `updateEntity` (`old = e;`).
  - `SchoolService.java`: Same injection and `updateEntity` fixes; populated all `SchoolDTO` fields (`creationDate`, `updateDate`, `numClasses`, `numLinks`); added conflict/not-found handling.
- **Controllers**:
  - `SchoolController.java`: Was an empty `@Controller`. Converted to full `@RestController` under `/api/schools` with CRUD endpoints.
- **Jackson 3 compatibility**: Used `tools.jackson.databind.*` matching Spring Boot 4.1.1 dependencies.

### Python Excel Parser (`Systems/ExcelSystem/Parser/`)
- Fixed `NameError`: `: string` → `: str`.
- Fixed target file: switched from `export_notesCC_3APIC-1_0033.xlsx` to `ListEleve_20240408.xlsx`.
- Fixed `classes.txt`: replaced `NotesCC` with all 9 worksheet names from `ListEleve_20240408.xlsx`.
- Fixed `line[:-1]` truncation bug (which turned `NotesCC` into `NotesC`) → `line.strip()`.
- Fixed `is_valid_path` rejecting paths containing dots in directory names → `is_valid_excel_path` using `pathlib.Path`.
- Fixed `MapRequest` column offset bug (`column + self.startColumn >= size`).
- Fixed `open_sheet` returning `None` crashing `parse_sheet` (`spreadsheet.empty`) and added `header=None` so row indices match Excel rows accurately.
- Fixed unclosed file handle (`with open(...)`) and top-level execution (wrapped in `if __name__ == "__main__":` with `argparse` CLI).
- Added Massar metadata extraction (rows 5–8), Arabic header validation (row 10), whitespace/tab cleanup, gender mapping (`ذكر`/`أنثى` → `MALE`/`FEMALE`), ISO date normalization, Massar code regex validation, duplicate detection, and JSON output.

### Frontend (`Frontend/`)
- Replaced default Vite counter template (`App.jsx`) and title (`"frontend"` in `index.html`).
- Added API proxy (`/api` → `http://localhost:8080`) in `vite.config.js`.

---

## 4. Missing Files Created

### Root
- `.gitignore` — ignores `target/`, `node_modules/`, `dist/`, `__pycache__/`, `.pytest_cache/`, and LibreOffice `.~lock.*#` files.
- `README.md` — concise project overview and startup instructions.
- `PROJECT_AUDIT_AND_FIXES.md` — this report.

### Backend (`Backend/`)
- `.mvn/wrapper/maven-wrapper.properties`
- `src/main/resources/db/schema.sql` — PostgreSQL reference schema matching all JPA entities.
- `src/main/java/stud/app/Entities/GradingConfig.java`
- `src/main/java/stud/app/Repositories/GradingConfigRepo.java`
- `src/main/java/stud/app/DataTransmissionObjects/{SchoolDTO,StudentDTO,GradingDTOs,ApiDTOs}.java`
- `src/main/java/stud/app/Exceptions/{ResourceNotFoundException,BadRequestException,ConflictException,GlobalExceptionHandler}.java`
- `src/main/java/stud/app/Security/PasswordUtil.java`
- `src/main/java/stud/app/Config/{WebCorsConfig,DataInitializer}.java`
- `src/main/java/stud/app/Services/{GradingService,StudentService,ClassEntityService,SchoolYearService,AssessmentService,AuthService,ExcelIntegrationService}.java`
- `src/main/java/stud/app/Controllers/{StudentController,ClassController,AcademicController,GradingController,AuthController,ExcelController}.java`
- `src/test/java/stud/app/{GradingServiceTest,PasswordUtilTest}.java`

### ExcelSystem & GradingSystem (`Systems/`)
- `Systems/ExcelSystem/Exporter/exporter.py` — Massar-compatible `NotesCC` Excel exporter with RTL layout, merged cells, `#1#`/`#2#`/`#4#`/`#100#` markers, hidden `Data` sheet (`مبرر`), `0.00` formatting, `0–20` data validation, and pre-export checks.
- `Systems/ExcelSystem/requirements.txt`
- `Systems/ExcelSystem/README.md`
- `Systems/ExcelSystem/tests/test_excel_system.py`
- `Systems/GradingSystem/README.md`

### Frontend (`Frontend/`)
- `Frontend/src/services/api.js` — centralized API service layer.
- `Frontend/src/i18n/translations.js` — English, French, and Arabic (RTL) translations (SRS CO-4).
- Updated `Frontend/src/App.jsx`, `Frontend/src/index.css`, `Frontend/index.html`, and `Frontend/vite.config.js`.

---

## 5. Verification Results

| Component | Command | Result |
| --- | --- | --- |
| Python ExcelSystem | `pytest Systems/ExcelSystem/tests/ -v` | **4/4 passed** (parsed all 9 classes / 322 students from `ListEleve_20240408.xlsx` with 0 issues; duplicate detection; Massar `NotesCC` export; out-of-range score rejection) |
| Backend Compile | `mvn -o -Daether.syncContext.named.factory=noop test-compile` (clean) | **BUILD SUCCESS** — 57 main Java sources + 3 test sources compiled cleanly with 0 errors and 0 Lombok warnings (`Student.isArchived`/`setArchived` verified via `javap`) |
| Java Grading & Security Logic | Direct `java` assertion runner against compiled `Backend/target/classes` | **PASSED** (`calculateExamTotal`, direct/inverse activity normalization including zero-max edge case, semester GPA `18.67`, PBKDF2 hashing & password policy) |
| Frontend Lint & Build | `npm run lint && npm run build` | **0 warnings, 0 errors**, production build succeeded (`dist/` built in ~216 ms) |

> **Offline environment note:** `org.postgresql:postgresql:42.7.13` and `maven-surefire-plugin:3.5.6` were not pre-cached in `~/.m2/repository`, so full `./mvnw test` and runtime PostgreSQL startup could not be executed offline.

---

## 6. Remaining Manual Actions

1. **Update binary SRS files** (`Documents/Software Requirements Specification.odt` and re-export `.pdf`):
   - Page 3 (`CO-3`): Change `H2` → `PostgreSQL`.
   - Page 7: Change `NOTE: The grading system is going to be coded in C++...` → `NOTE: The grading system is coded in Java inside the Spring Boot backend.`
   - Page 3 (`Operating Environment`): Replace `RAM: to be decided` / `Disk Space: to be decided` and Page 8–9 UI section (`To be discussed.`) when finalized.
2. **Update binary UML diagrams** (`Analysis/Diagrams/`):
   - `System Architecture Diagram.png`: Change `H2 Database` → `PostgreSQL Database` and add the `ExcelSystem (Python)` integration node.
   - `Class Diagram.png`: Update `Grade 1 --- 1 Assessment` → `Grade 0..n --- 1 Assessment`, `Exam 2..n --- 1 Semester` → `Exam 1..n --- 1 Semester`, add `Student.archived`, `ActivityType.inverseScoring`, `GradingConfig`, and align `Professor`/`Class` & `Professor`/`Subject` cardinalities.
3. **Clean up LibreOffice lock files** in `Ressources/` (`.~lock.ListEleve_20240408.xlsx#` and `.~lock.export_notesCC_3APIC-1_0033.xlsx#`) once closed in LibreOffice.
4. **Online Maven sync & PostgreSQL start**: Run `cd Backend && ./mvnw test` once online to fetch `postgresql:42.7.13` and `maven-surefire-plugin:3.5.6`, create the `studapp` PostgreSQL database, and start the backend.
5. **Security hardening (future iteration)**: Add Spring Security JWT/session tokens if the app is ever exposed beyond localhost.
