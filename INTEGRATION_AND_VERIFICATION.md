# StudApp / MassarAI — Frontend–Backend Integration, Features & Verification

**Date:** 2026-12-23  
**Stack:** React 19 + Vite + Tailwind CSS v4 (`Frontend/`) · Java 21 / Spring Boot 4.1.1 (`Backend/`) · PostgreSQL (`studapp`) · Python `ExcelSystem` (`Systems/ExcelSystem/`)

This document complements [PROJECT_AUDIT_AND_FIXES.md](./PROJECT_AUDIT_AND_FIXES.md) and [FEATURES_AND_IMPLEMENTATION.md](./FEATURES_AND_IMPLEMENTATION.md) by documenting the full Frontend–Backend integration, the new **Semesters Settings** page, dynamic **Gradebook**, **Massar Excel Import/Export** integration, **weighted Java grading engine**, all API endpoints, polish fixes, and live end-to-end test results.

---

## 1. Architecture & Stack Alignment

Per project decisions (overriding outdated references in `Documents/Software Requirements Specification.pdf` and `Analysis/Diagrams/`):

- **Frontend:** React 19 + Vite + **Tailwind CSS v4** (`@tailwindcss/vite`) in `Frontend/`. All original visual styling and layout tokens (dark sidebar + light workspace, emerald accent, monospace tabular numbers) were preserved while connecting every page to the live Spring Boot REST API (`/api` proxied to `http://localhost:8080`).
- **Backend:** Java + Spring Boot 4.1.1 REST API (`Backend/`) with **PostgreSQL** persistence (`studapp` database).
- **Grading System:** Pure **Java** inside `Backend/src/main/java/stud/app/Services/GradingService.java` using `BigDecimal` precision (replaces C++ note in the SRS).
- **Excel Subsystem:** **Python** scripts invoked directly by `ExcelIntegrationService.java`:
  - Import parser: `Systems/ExcelSystem/Parser/parser.py` (parses `ListEleve*.xlsx`).
  - Export generator: `Systems/ExcelSystem/Exporter/exporter.py` (generates Massar-compatible `export_notesCC_*.xlsx`).

---

## 2. Summary of Completed Work

| Requirement | Implementation | Key Files |
| --- | --- | --- |
| Connect Frontend to Backend | Removed legacy mock/separate API (`src/api/auth.js`), unified all HTTP calls in `src/services/api.js`, wired `AuthContext` & `ClassDataContext` to PostgreSQL via Spring Boot. | `Frontend/src/services/api.js`, `Frontend/src/context/AuthContext.jsx`, `Frontend/src/context/ClassDataContext.jsx`, `Frontend/src/components/AppLayout.jsx`, `Frontend/src/routes/AppRoutes.jsx` |
| Auth & Teacher Profile | Connected login, register (auto-creates initial school year with 2 semesters), teacher/school profile editing, Class CRUD (with HTTP 409 safe delete), and **PBKDF2-HMAC-SHA256 password change** endpoint. | `LoginPage.jsx`, `RegisterPage.jsx`, `ProfilePage.jsx`, `AuthController.java`, `AuthService.java`, `ApiDTOs.java` |
| **Semesters Settings** page | Added `/semesters` page where teachers choose the number of semesters per school year (min 2), exams per semester (min 1), sub-exams per exam (min 1), and integrated activities (built-in or custom, direct `+` or inverse `−`). Every group has **synced weight sliders capped at 100%** plus **Even Split**, passing grade control, and HTTP 409 safe deletion modal. | `Frontend/src/pages/dashboard/SemestersSettingsPage.jsx`, `Frontend/src/utils/weightUtils.js`, `SchoolYearService.java`, `AssessmentService.java` |
| **Dynamic Gradebook** | Table columns dynamically adapt to the exact number of exams, sub-exams, and integrated activities configured for the active semester. Supports Excel-like partial bulk saves, cell dirty highlighting, `Discard`, **absence (`abs`) toggles on both sub-exams and integrated activities**, client & server bounds validation (`0..maxScore`, never `>20`), student add/edit/archive/delete, search/filter, and one-click Massar `.xlsx` export. | `Frontend/src/pages/dashboard/GradebookPage.jsx`, `AcademicController.java`, `AssessmentService.java` |
| **Massar Import (Preview + Confirm)** | Drag-and-drop upload of `ListEleve*.xlsx` invokes `parser.py` via `POST /api/excel/import/preview`. Backend annotates each row with `alreadyExists` against PostgreSQL. Teachers inspect per-sheet tabs, school metadata, validation issues, edit rows inline, toggle `Skip duplicates`, and click **Confirm Import** (`POST /api/excel/import/confirm`) to persist classes & students. | `Frontend/src/pages/dashboard/ImportExportPage.jsx`, `ExcelController.java`, `ExcelIntegrationService.java`, `Systems/ExcelSystem/Parser/parser.py` |
| **Massar Export (`NotesCC`)** | Downloads `export_notesCC_<class>_S<sem>.xlsx` matching `Ressources/export_notesCC_3APIC-1_0033.xlsx` (RTL `NotesCC` sheet, hidden `Data` sheet with `مبرر`, `#1#`/`#2#`/`#4#`/`#100#` markers, `0.00` formatting, `[0..20]` validation, ungraded cells left blank). Shows an info banner if a semester has `> 2` exams since Massar's standard template contains 2 exam columns + IA total. | `Frontend/src/pages/dashboard/ImportExportPage.jsx`, `ExcelIntegrationService.java`, `Systems/ExcelSystem/Exporter/exporter.py` |
| **Live Gemini AI Chat (`/chatai`)** | Replaced static `buildDemoReply` with a live server-side Gemini REST integration (`x-goog-api-key` header, `Backend/.env` gitignored). Teachers select a class, semester, and optionally a student; every turn injects a fresh compact snapshot of the **entire database** (professor, schools, grading config, years, semesters, exams, sub-exams, activities, all classes, all active/archived students, grades, absences, remarks, computed GPAs/rankings, and focused student profile) into `system_instruction`. Supports multi-turn history, FR/AR/Darija/EN, markdown tables, `localStorage` persistence, and live status badge. | `Backend/src/main/java/stud/app/Services/GeminiAiService.java`, `AiController.java`, `AiDTOs.java`, `Backend/.env.example`, `Frontend/src/pages/dashboard/ChatAIPage.jsx`, `Frontend/src/services/api.js` |
| **Dashboard & Student Profile** | Dashboard shows live KPIs, class average, pass rate, grade distribution filter bars, Top 3 & Bottom 3 mini profiles, and sortable roster. Added `/students/:id` profile page showing per-semester exam/activity breakdowns, yearly weighted GPA, and archived history. | `DashboardPage.jsx`, `StudentProfilePage.jsx`, `GradingService.java` |
| **Weighted Java Grading Engine** | Verified and reused pure Java `BigDecimal` engine supporting configurable semester weights, GPA split (`Exams%` vs `Activities%`), exam weights, sub-exam weights & max scores, and direct/inverse normalized activities. Every output is strictly clamped to `[0.00, 20.00]`. | `Backend/src/main/java/stud/app/Services/GradingService.java`, `Backend/src/test/java/stud/app/GradingServiceTest.java` |

---

## 3. Grading Engine Formulas (`GradingService.java`)

All arithmetic uses `BigDecimal` (`MathContext.DECIMAL128`), rounds `HALF_UP` to 2 decimals, and clamps to `[0.00, cap]` (`cap = min(examMaxScore, 20.00)`):

1. **Sub-Exams → Exam Total ($ET$):**
   $$ET = \text{clamp}\left(\sum_{k} \left(\frac{\text{clamp}(s_k, 0, M_k)}{M_k} \cdot \text{cap} \cdot \frac{w_k}{100}\right),\ 0,\ \text{cap}\right)$$
2. **Integrated Activities → Total ($IAT$):**
   - Direct (`+`): $\text{norm} = \text{clamp}\left(M \cdot \frac{s}{S_{\max}},\ 0,\ M\right)$ (0 if $S_{\max} = 0$)
   - Inverse (`−`): $\text{norm} = \text{clamp}\left(M - M \cdot \frac{s}{S_{\max}},\ 0,\ M\right)$ ($M$ if $S_{\max} = 0$)
   $$IAT = \text{clamp}\left(\sum_{j} \left(\frac{\text{norm}_j}{M_j} \cdot \text{cap} \cdot \frac{w_j}{100}\right),\ 0,\ \text{cap}\right)$$
3. **Exams Aggregate & Semester GPA:**
   $$\text{ExamsAgg} = \text{clamp}\left(\sum_{i} \left(ET_i \cdot \frac{W_i^{\text{exam}}}{100}\right),\ 0,\ \text{cap}\right)$$
   $$\text{GPA}_{\text{sem}} = \text{clamp}\left(\text{ExamsAgg} \cdot \frac{W^{\text{exams}}}{100} + IAT \cdot \frac{W^{\text{activities}}}{100},\ 0,\ \text{cap}\right)$$
4. **Yearly GPA:**
   $$\text{GPA}_{\text{year}} = \text{clamp}\left(\sum_{m} \left(\text{GPA}_{\text{sem},m} \cdot \frac{W_m^{\text{sem}}}{100}\right),\ 0,\ \text{cap}\right)$$

Default seed values (4 activities at `25%` each with `maxScore = 5`, exams `50%` / activities `50%`) cleanly recover `IAT = P + B + A + N` in `[0, 20.00]`.

---

## 4. Key Changes Made in This Continuation Pass

- **`Frontend/src/pages/dashboard/GradebookPage.jsx`**
  - Added consistent `abs` (absent) toggle buttons and dirty/absent cell styling to **Integrated Activity** cells (matching sub-exam cells) and the 0-sub-exam fallback input.
- **`Frontend/src/pages/dashboard/ImportExportPage.jsx`**
  - Ensured `exportClassId` / `exportSemId` stay synchronized with available classes and semesters after imports/deletions.
  - Added an informational warning banner in Export mode when the chosen semester has more than 2 exams, explaining Massar's standard 2-exam + IA column layout (`#1#`, `#2#`, `#4#`).
- **Previously staged integration changes verified & kept intact:**
  - `Backend/src/main/java/stud/app/Controllers/AuthController.java`, `AuthService.java`, `ApiDTOs.java` — added `PUT /api/auth/professors/{id}/password` and automatic initial school year creation on registration/onboarding.
  - `Backend/src/main/java/stud/app/Services/ExcelIntegrationService.java` — added `alreadyExists` & `existingInDatabase` preview annotation, `skipDuplicates` update-or-skip handling, safe date parsing, and script-path fallback resolution.
  - `Frontend/src/pages/dashboard/SemestersSettingsPage.jsx`, `StudentProfilePage.jsx`, `DashboardPage.jsx`, `ProfilePage.jsx`, `ChatAIPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `AppLayout.jsx`, `AppRoutes.jsx`, `AuthContext.jsx`, `ClassDataContext.jsx`, `services/api.js`, `utils/weightUtils.js`.

---

## 5. REST API Endpoints Wired to the Frontend

| Area | Endpoints |
| --- | --- |
| Auth & Profile | `GET /api/auth/status`, `POST /api/auth/register`, `POST /api/auth/onboarding`, `POST /api/auth/login`, `GET /api/auth/profile`, `PUT /api/auth/professors/{id}/profile`, `PUT /api/auth/professors/{id}/password`, `PUT /api/auth/professors/{id}/classes`, `GET/POST /api/auth/subjects` |
| Schools & Classes | `GET/POST /api/schools`, `GET/PUT/DELETE /api/schools/{id}`, `GET/POST /api/classes`, `PUT/DELETE /api/classes/{id}` |
| Students | `GET/POST /api/students`, `GET/PUT/DELETE /api/students/{id}`, `PATCH /api/students/{id}/archive?archived=` |
| Academic Structure | `GET/POST /api/academic/years`, `PUT /api/academic/years/{id}/semester-weights`, `POST /api/academic/years/{id}/semesters`, `DELETE /api/academic/semesters/{id}`, `PUT /api/academic/semesters/{id}/structure`, `GET/POST /api/academic/semesters/{id}/exams`, `DELETE /api/academic/exams/{id}`, `POST /api/academic/exams/{id}/sub-exams`, `DELETE /api/academic/sub-exams/{id}`, `GET/POST /api/academic/activity-types`, `GET/POST /api/academic/semesters/{id}/activities`, `DELETE /api/academic/activities/{id}` |
| Grades | `GET /api/academic/classes/{classId}/grades`, `GET /api/academic/students/{studentId}/grades`, `PUT /api/academic/grades`, `PUT /api/academic/grades/bulk`, `DELETE /api/academic/grades/{gradeId}`, `DELETE /api/academic/assessments/{id}/grades` |
| Grading & Stats | `GET/PUT /api/grading/config`, `GET /api/grading/classes/{classId}/semesters/{semesterId}/statistics`, `GET /api/grading/students/{studentId}/profile?semesterId=` |
| ExcelSystem | `POST /api/excel/import/preview`, `POST /api/excel/import/confirm`, `GET /api/excel/export/classes/{classId}/semesters/{semesterId}` |
| Gemini AI Assistant | `GET /api/ai/status`, `POST /api/ai/chat` (reads `GEMINI_API_KEY` from env or gitignored `Backend/.env`) |

---

## 6. Verification & Test Results

All suites were executed after the final edits:

| Suite | Command / Method | Result |
| --- | --- | --- |
| Python ExcelSystem | `python3 -m pytest Systems/ExcelSystem/tests/ -v` | **4 / 4 PASS** (0.85s) |
| Frontend Lint & Build | `cd Frontend && npm run lint && npm run build` | **0 errors** (15 non-blocking React compiler lint warnings), production bundle built cleanly in `dist/` (720ms) |
| Backend Compile | `cd Backend && mvn -o -Daether.syncContext.named.factory=noop test-compile` | **BUILD SUCCESS** (offline cache) |
| Backend Unit Tests | Executed `GradingServiceTest` (6), `DtoSerializationTest` (2), `PasswordUtilTest` (2), `GeminiAiServiceTest` (3) via direct Java reflection runner against compiled classes | **13 / 13 PASS** |
| **Live End-to-End Suite** | Booted real Spring Boot backend + isolated temporary PostgreSQL (`initdb` on port `55432`) + Python `ExcelSystem` | **12 / 12 PASS** (14s) |
| **Gemini AI E2E Suite** | Booted Spring Boot + temp PostgreSQL loaded with real 9 classes / 322 students + local mock Gemini endpoint | **PASS** (`Backend/.env` loaded, `x-goog-api-key` header sent, 30,729-char full DB snapshot injected, multi-turn history preserved, key never leaked) |

### Live E2E Scenarios Verified (`12/12 PASS`)
1. Spring Boot + PostgreSQL boot and schema auto-update (`ddl-auto=update`).
2. Auth status (`initialized=false`), register (auto-creates school year + 2 default semesters), login, wrong-current-password rejection (`400`), PBKDF2 password change, login with new password.
3. `POST /api/excel/import/preview` parsing real `Ressources/ListEleve_20240408.xlsx` → **9 classes, 322 students, 0 existing**.
4. `POST /api/excel/import/confirm` persisting all **9 classes and 322 students**; re-preview detects **322 already in DB**; re-confirm with `skipDuplicates=true` skips all 322.
5. Semesters settings: add 3rd semester, enforce min-2 deletion (`400`), reject semester weights `>100%` (`400`), save valid weights (`40/40/20`).
6. Dynamic structure: add 3 exams, add custom sub-exam (`Lab Work /10`), create custom activity type (`Homework`), balance weights (`70%` exams / `30%` activities).
7. Manual `StudentDTO` creation with omitted `archived` field (Jackson 3 compatibility) and deletion.
8. Bulk grade save, score bounds validation (`>20` and `>maxScore` rejected with `400`), absence flag handling, and weighted class statistics (`top=12.42`, `avg=4.06`, Top 3 & Bottom 3, all GPAs in `[0, 20.00]`).
9. Safe deletion conflict protection (`409` on graded exam/sub-exam/activity; `204` on ungraded 3rd semester).
10. Student archiving excludes student from active rankings while preserving full history on `/api/grading/students/{id}/profile`.
11. Massar `NotesCC` `.xlsx` export verified cell-by-cell (`NotesCC` RTL, hidden `Data` sheet with `مبرر`, `#1#`/`#2#`/`#4#`/`#100#` markers, exported grade present, ungraded student cells blank).
12. Class CRUD and HTTP `409` protection when deleting a class that still contains students.

> **Notes:**
> - `maven-surefire-plugin:3.5.6` and `maven-dependency-plugin:3.10.0` are not cached offline in `~/.m2/repository`, so unit tests were run directly against the compiled classes via Java reflection. Running `cd Backend && ./mvnw test` once online will cache the Maven plugins.
> - Frontend lint reports 15 existing `oxlint` warnings (`react/set-state-in-effect` and `preserve-manual-memoization`) and **0 errors**.

---

## 7. Running Locally

```bash
# 1. Ensure PostgreSQL is running with database 'studapp'
#    (override via DB_URL, DB_USERNAME, DB_PASSWORD env vars)

# 2. Backend (Spring Boot on :8080)
cd Backend
./mvnw spring-boot:run

# 3. Frontend (Vite dev server on :5173, proxies /api -> :8080)
cd Frontend
npm install
npm run dev

# 4. Python ExcelSystem tests
python3 -m pytest Systems/ExcelSystem/tests/ -v
```
