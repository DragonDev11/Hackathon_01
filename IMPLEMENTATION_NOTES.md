# Noqta — School Year Selector & Strict Year Scoping Notes

**Date:** 2026-12-24  
**Stack:** React 19 + Vite + Tailwind CSS v4 (`Frontend/`) · Java 21 / Spring Boot 4.1.1 (`Backend/`) · PostgreSQL (`studapp`) · Python `ExcelSystem`

This document records the schema, REST API, backend hardening, frontend cascading state, and verification updates completed to add a **School Year Selector** next to the Class and Semester selectors and enforce strict school-year isolation across the entire Noqta application.

---

## 1. Database Schema & Entity Model

Updated in `Backend/src/main/resources/db/schema.sql`, `ClassEntity.java`, and `Student.java`:

- **`classes`**:
  - Added `school_year_id BIGINT NOT NULL REFERENCES school_years(id) ON DELETE RESTRICT`.
  - Replaced global class uniqueness with composite unique constraint `UNIQUE (school_year_id, name)`.
  - Added index `idx_classes_school_year ON classes(school_year_id)`.
- **`students`**:
  - Added `school_year_id BIGINT NOT NULL REFERENCES school_years(id) ON DELETE RESTRICT`.
  - Replaced global `massar_code` uniqueness with composite unique constraint `UNIQUE (school_year_id, massar_code)` so the same student can be enrolled across consecutive school years without conflict.
  - Added indexes `idx_students_school_year ON students(school_year_id)` and `idx_students_class_id ON students(class_id)`.
- **Repository scoping**:
  - `SchoolYearRepo`: `findAllByOrderByStartYearDescEndYearDesc()`, `findTopByOrderByStartYearDescEndYearDesc()` (defaults to latest school year).
  - `ClassEntityRepo`: `findBySchoolYearIdOrderByNameAsc(...)`, `findBySchoolYearIdAndNameIgnoreCase(...)`, `existsBySchoolYearIdAndNameIgnoreCase(...)`, `countBySchoolYearId(...)`.
  - `StudentRepo`: `findBySchoolYearIdOrderByFamilyNameAscNameAsc(...)`, `findBySchoolYearIdAndArchivedFalseOrderByFamilyNameAscNameAsc(...)`, `findBySchoolYearIdAndMassarCodeIgnoreCase(...)`, `existsBySchoolYearIdAndMassarCodeIgnoreCase(...)`, `countBySchoolYearId(...)`.
  - `GradeRepo`: `findByStudentStudentClassIdAndAssessmentIdIn(...)`, `findByStudentSchoolYearId(...)`, `countByStudentSchoolYearId(...)`.

> **Migration note for existing PostgreSQL databases:** Backfill `school_year_id` on pre-existing `classes` and `students` rows to the active `school_years.id` before applying `NOT NULL` and the composite unique constraints `(school_year_id, name)` and `(school_year_id, massar_code)`.

---

## 2. REST API & Backend Isolation

All relevant endpoints accept and enforce `schoolYearId` (returning HTTP `400` on mismatched year/class/semester/student combinations and HTTP `404` for unknown IDs):

| Area | Endpoint | Year Scoping |
| --- | --- | --- |
| School Years & Semesters | `GET /api/academic/years`, `GET /api/academic/years/{yearId}/semesters` | Ordered latest year first; validates year exists. |
| Classes | `GET /api/classes?schoolYearId=`, `POST/PUT /api/classes`, `DELETE /api/classes/{id}?schoolYearId=` | Filters by year; rejects cross-year rename/move/delete (`400`). |
| Students | `GET /api/students?schoolYearId=&classId=&includeArchived=&search=`, `POST/PUT /api/students` | Enforces `class.schoolYear == student.schoolYear == schoolYearId`; allows same Massar code in different years. |
| Grades & Structure | `GET /api/academic/classes/{classId}/grades?schoolYearId=&semesterId=`, `GET /api/academic/students/{studentId}/grades?schoolYearId=&semesterId=`, `PUT /api/academic/grades`, `PUT /api/academic/grades/bulk`, `PUT /api/academic/semesters/{semesterId}/structure` | Rejects cross-year grade upserts/bulk saves and cross-semester sub-exam edits (`400`). |
| Grading & Statistics | `GET /api/grading/classes/{classId}/semesters/{semesterId}/statistics?schoolYearId=`, `GET /api/grading/students/{studentId}/profile?semesterId=&schoolYearId=` | Class average, pass rate, at-risk count, rankings, and archived student history are strictly scoped to the selected year & semester assessments. |
| Excel Import / Export | `POST /api/excel/import/preview?schoolYearId=`, `POST /api/excel/import/confirm?schoolYearId=`, `GET /api/excel/export/classes/{classId}/semesters/{semesterId}?schoolYearId=` | Duplicate checks & persisted classes/students target the selected year; exported `.xlsx` filenames include `<startYear>-<endYear>_` (e.g., `export_notesCC_2026-2027_3APIC-1_S1.xlsx`) and filter remarks strictly to the exported semester. |
| Profile | `GET /api/auth/profile?professorId=&schoolYearId=` | Class counts and active student totals reflect the selected year. |
| AI Assistant | `GET /api/ai/status?schoolYearId=`, `POST /api/ai/chat` (`schoolYearId` in body) | Injects a strictly year-scoped database snapshot into Gemini's system prompt; rejects mismatched class/semester/student IDs. |

### Hardening fixes completed in this pass
- **`SchoolYearService.updateSemesterStructure`**: Added validation that every sub-exam ID in `req.getSubExams()` belongs to the target `semesterId` (prevents cross-semester/cross-year mutation).
- **`GradingService.computeArchivedStudentSemesterResult`**: Switched from `loadGradesByStudent(classId)` to `loadGradesByStudent(classId, semesterAssessmentIds)`.
- **`ExcelIntegrationService.exportClassNotesCC`**: Injected `ExamRepo`, `SubExamRepo`, and `ActivityRepo` and scoped `gradesByStudent` strictly to `semesterAssessmentIds` so teacher remarks from other semesters cannot leak into an exported workbook.

---

## 3. Frontend (`Frontend/`) Updates

- **Top bar selector (`AppLayout.jsx`)**:
  - Sharp, zero-radius, monochrome school year dropdown placed directly beside the class and semester selectors in the shared header.
  - Sidebar academic year micro-label dynamically displays the active school year.
- **Cascading state & stale-request guards (`ClassDataContext.jsx`)**:
  - Persists active selection in `localStorage` and URL query parameter `?schoolYearId=` (also reads legacy `?yearId=`).
  - Defaults to the teacher's latest/active school year (first item from backend descending list).
  - Switching years immediately aborts in-flight year/details fetches, increments request sequence counters, clears stale classes/students/grades/statistics, and cascades to the new year's first valid class and semester (or empty state).
- **Page-by-page scoping audit & fixes**:
  - **`AuthContext.jsx`**: `refreshProfile(profId, schoolYearId)` now passes `schoolYearId`.
  - **`DashboardPage.jsx`**: Resets `tierFilter` and `activeStudentId` on year/class/semester change; displays `selectedYearLabel` in KPI subtitle and empty-year state.
  - **`GradebookPage.jsx`**: Scopes unsaved drafts by `yearId:classId:semesterId`; passes `selectedYearId` on `.xlsx` export and student create/edit payloads; shows year-specific empty state.
  - **`ImportExportPage.jsx`**: Clears stale parsed previews when `selectedYearId` changes; resets export class/semester dropdowns when a year has 0 classes/semesters; passes `selectedYearId` with `AbortController` to preview, confirm, statistics, and `.xlsx` export calls; updates import/export headings with `selectedYearLabel`.
  - **`ChatAIPage.jsx`**: Passes `selectedYearId` to `api.getAiStatus(...)` (with `AbortController`) and `api.sendAiChat(...)`; resets `focusedStudentCode` when year changes; updates AI context card and empty class option to reflect the active year.
  - **`ProfilePage.jsx`**: Refreshes professor profile on `selectedYearId` change; passes `schoolYearId` on class create/update/delete and `refreshClasses(selectedYearId)`; displays `selectedYearLabel` in the Classes Taught heading.
  - **`StudentProfilePage.jsx`**: Passes `selectedYearId` with `AbortController` to `api.getStudentProfile(...)` and displays `student.schoolYearLabel`.
  - **`SemestersSettingsPage.jsx`**: Passes `selectedYearId` explicitly on all `refreshClassDetails(...)` calls.

---

## 4. Verification Results

- **Backend unit & MockMvc tests** (executed against compiled `Backend/target/classes` + `Backend/target/test-classes` via Java runner because `maven-surefire-plugin:3.5.6` is not cached offline):
  - `GradingServiceTest`: **6 / 6 PASS**
  - `DtoSerializationTest`: **2 / 2 PASS**
  - `PasswordUtilTest`: **2 / 2 PASS**
  - `GeminiAiServiceTest`: **3 / 3 PASS** (updated prompt brand assertion from `MassarAI` to `NoqtaAI`)
  - `SchoolYearScopingTest`: **7 / 7 PASS** (class isolation & empty-year state, cross-year update/delete rejection, same Massar code across years & cross-year move rejection, isolated class avg/pass rate/at-risk count, grade & sub-exam cross-year mutation rejection, AI snapshot isolation, `MockMvc` HTTP `400` on mismatched year/class/semester)
  - **Total: 20 / 20 PASS**
- **Backend Maven compile**: `cd Backend && ./mvnw -o -Daether.syncContext.named.factory=noop test-compile` — **BUILD SUCCESS**
- **Python ExcelSystem tests**: `python3 -m pytest Systems/ExcelSystem/tests/ -v` — **4 / 4 PASS**
- **Frontend lint & production build**: `cd Frontend && npm run lint && npm run build` — **0 errors** (19 existing `oxlint` warnings), built cleanly in `dist/` (831ms)
- **`Ressources/` untouched**: verified no edits to any file inside `Ressources/`.

> **Note:** Running `cd Backend && ./mvnw test` once online will download `maven-surefire-plugin:3.5.6` into `~/.m2/repository` so Maven runs the full test suite directly.
