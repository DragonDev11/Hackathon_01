# StudApp — Features, Fixes, Grading Formulas & CRUD Verification

**Date:** 2026-12-23  
**Database:** PostgreSQL (`studapp`)  
**Stack:** React (Vite) · Spring Boot 4.1.1 / Java 21 · PostgreSQL · Python ExcelSystem (`openpyxl` / `pandas`)

This document complements [PROJECT_AUDIT_AND_FIXES.md](./PROJECT_AUDIT_AND_FIXES.md) and documents every feature, bug fix, formula, API endpoint, database update, and verification result completed for this release.

---

## 1. Feature Summary

| Requested Feature | Status | Key Files |
| --- | --- | --- |
| Fix manual Student addition (`StudentDTO` error) | Done & Verified Live | `application.properties`, `StudentDTO.java`, `StudentService.java`, `StudentController.java`, `DtoSerializationTest.java` |
| Grades page (choose class, semester, exam; Excel-like partial save; Massar export) | Done & Verified Live | `GradesPage.jsx`, `AcademicController.java`, `AssessmentService.java`, `ExcelController.java`, `ExcelIntegrationService.java` |
| Semesters & Weights page (synced sliders capped at 100%, safe deletion) | Done & Verified Live | `SemestersPage.jsx`, `WeightSliders.jsx`, `weightUtils.js`, `SchoolYearService.java`, `AssessmentService.java`, `SubExam.java` |
| Weighted Grading System strictly bounded in `[0, 20.00]` | Done & Verified | `GradingService.java`, `GradingConfig.java`, `GradingServiceTest.java` |
| Dashboard with Top 3 & Most Struggling 3 mini profiles | Done & Verified Live | `App.jsx`, `GradingService.java`, `GradingDTOs.java` |
| User (Professor) Profile page (with Class CRUD) | Done & Verified Live | `ProfilePages.jsx`, `AuthController.java`, `AuthService.java`, `ClassEntityService.java` |
| Student Profile page (current semester + yearly GPA, incl. archived history) | Done & Verified Live | `ProfilePages.jsx`, `GradingService.java` |
| Multi-step first-time Onboarding Wizard (4 pages + weight sliders) | Done & Verified Live | `OnboardingWizard.jsx`, `AuthController.java`, `AuthService.java` |
| Full CRUD validation & conflict protection (HTTP 400 / 409) | Done & Verified Live | `StudentService.java`, `ClassEntityService.java`, `SchoolService.java`, `SchoolYearService.java`, `AssessmentService.java` |

---

## 2. Root Cause & Fix: `StudentDTO` Error

**Reported error:**
```text
Type definition error: [simple type, class stud.app.DataTransmissionObjects.StudentDTO]
```

**Root causes addressed:**
1. Spring Boot 4.1.1 uses **Jackson 3** (`tools.jackson.databind`), which enables `FAIL_ON_NULL_FOR_PRIMITIVES` by default when JSON omits primitive fields (such as `boolean archived`).
2. `Backend/src/main/resources/application.properties` now sets:
   ```properties
   spring.jackson.deserialization.fail-on-null-for-primitives=false
   ```
3. `StudentDTO` uses explicit Lombok `@Data`, `@Builder`, `@NoArgsConstructor`, and `@AllArgsConstructor`, verified with both Jackson 3 unit tests (`DtoSerializationTest`) and live `POST /api/students` requests with omitted `archived`.
4. `App.jsx` preserves `archived` when editing an existing student instead of resetting it to `false`.

---

## 3. PostgreSQL (`studapp`) Schema & Migration Fixes

- **New table:** `sub_exams` (JOINED inheritance child of `assessments`) stores `title`, `weight` (0–100%), `max_score` (1–20), and `exam_id`.
- **New columns added cleanly by Hibernate `ddl-auto=update`:**
  - `semesters`: `weight`, `activities_weight`, `exams_weight`
  - `exams`: `title`, `weight`
  - `activities`: `weight`, `max_score`
  - `grading_configs`: `exam_weight_percent`
- **Live migration fix applied to `studapp.grading_configs`:**
  - Added `exam_weight_percent NUMERIC(5,2) NOT NULL DEFAULT 50.00` (prevented Hibernate failure on the pre-existing row).
  - Updated legacy `activity_weight = 2.00` (from the old multiplier formula) to `50.00` (percentage split matching `exam_weight_percent = 50.00`).
- **Reference DDL:** [schema.sql](./Backend/src/main/resources/db/schema.sql) matches all 16 tables in `studapp`.

---

## 4. Grading System Formulas (`GradingService.java`)

All calculations use `BigDecimal` (`MathContext.DECIMAL128`) rounded to 2 decimal places (`HALF_UP`) and strictly clamped to `[0.00, cap]` where `cap = min(examMaxScore, 20.00)` (default `20.00`).

### 4.1 Sub-Exams → Exam Total ($ET$)
Each exam contains 1 or more weighted sub-exams whose weights sum to $\le 100\%$:
$$ET = \text{clamp}\left(\sum_{k} \left(\frac{\text{clamp}(s_k, 0, M_k)}{M_k} \cdot \text{cap} \cdot \frac{w_k}{100}\right),\ 0,\ \text{cap}\right)$$
For exams without sub-exams, `officialValue` / `integratedValue` use the legacy SRS weighted average (`(OE + IE) / 2` by default) or direct `value`, clamped to `[0, cap]`.

### 4.2 Integrated Activities → Total ($IAT$)
Each activity is normalized against the class maximum score $S_{\max}$ (SRS III.18):
- **Direct scoring** (e.g., Participation):
  $$P = \text{clamp}\left(M \cdot \frac{s}{S_{\max}},\ 0,\ M\right)$$
  (returns `0.00` when $S_{\max} = 0$)
- **Inverse scoring** (e.g., Behavior, Absence, Notebook):
  $$B = A = N = \text{clamp}\left(M - M \cdot \frac{s}{S_{\max}},\ 0,\ M\right)$$
  (returns `M` when $S_{\max} = 0$, meaning no infractions recorded)
- **Weighted Integrated Activities Total:**
  $$IAT = \text{clamp}\left(\sum_{j} \left(\frac{\text{norm}_j}{M_j} \cdot \text{cap} \cdot \frac{w_j}{100}\right),\ 0,\ \text{cap}\right)$$

### 4.3 Exams Aggregate & Semester GPA
$$\text{ExamsAgg} = \text{clamp}\left(\sum_{i} \left(ET_i \cdot \frac{W_i^{\text{exam}}}{100}\right),\ 0,\ \text{cap}\right)$$
$$\text{GPA}_{\text{sem}} = \text{clamp}\left(\text{ExamsAgg} \cdot \frac{W^{\text{exams}}}{100} + IAT \cdot \frac{W^{\text{activities}}}{100},\ 0,\ \text{cap}\right)$$

### 4.4 Yearly GPA
$$\text{GPA}_{\text{year}} = \text{clamp}\left(\sum_{m} \left(\text{GPA}_{\text{sem},m} \cdot \frac{W_m^{\text{sem}}}{100}\right),\ 0,\ \text{cap}\right)$$

### 4.5 Archived Students (SRS III.7)
- Excluded from active class rankings, `topStudents`, `strugglingStudents`, pass rate, and averages.
- Preserved in `StudentProfileDTO` via `computeArchivedStudentSemesterResult(...)`, so opening an archived student's profile still displays their historical exam totals, activity scores, and GPA.

### 4.6 Synced Weight Sliders
- Helper functions in `Frontend/src/components/weightUtils.js` (`clampSyncedWeights`, `balanceWeightsEvenly`) guarantee no slider group exceeds 100%.
- The backend independently validates every group sum $\le 100.00\%$ (with `0.01` rounding tolerance) and rejects violations with HTTP `400 Bad Request`.

---

## 5. Safe Deletion & Conflict Protection Rules

| Action | Rejected When | HTTP Status |
| --- | --- | --- |
| Delete **Semester** | Fewer than 2 remaining (SRS III.20) | `400 Bad Request` |
| Delete **Semester** | Has any recorded grades (exams, sub-exams, or activities) | `409 Conflict` |
| Delete **Exam** | Only 1 exam left in semester (SRS III.22) | `400 Bad Request` |
| Delete **Exam** | Exam or any of its sub-exams has grades | `409 Conflict` |
| Delete **Sub-Exam** | Only 1 sub-exam left in parent exam | `400 Bad Request` |
| Delete **Sub-Exam** | Sub-exam has recorded grades | `409 Conflict` |
| Delete **Activity** | Activity has recorded grades | `409 Conflict` |
| Delete **Class** | Class still has students (active or archived) | `409 Conflict` |
| Delete **School** | School still has linked classes | `409 Conflict` |
| Create/Update **School** | Blank name (`400`) or duplicate name (`409`) | `400` / `409` |
| Create/Update **Student** | Invalid Massar code (`[A-Z]\d{9}`), blank names, or duplicate Massar code | `400` / `409` |
| Save **Grades** | Score `< 0` or `> maxScore` (and never `> 20`) | `400 Bad Request` |
| Save **Weights** | Any corresponding group sum exceeds `100%` | `400 Bad Request` |

---

## 6. REST API Reference

| Group | Method & Path | Description |
| --- | --- | --- |
| **Auth / Onboarding** | `GET /api/auth/status` | Returns `{ initialized }` |
| | `POST /api/auth/register` | Basic professor registration |
| | `POST /api/auth/onboarding` | Atomic 4-step setup (professor, subject, school, year, semesters, exams, sub-exams, activities, config) |
| | `POST /api/auth/login` | PBKDF2-HMAC-SHA256 login |
| | `GET /api/auth/profile?professorId=` | Professor profile, school, classes taught, total active students, current year |
| | `PUT /api/auth/professors/{id}/profile` | Update professor & school details |
| | `PUT /api/auth/professors/{id}/classes` | Assign classes to professor |
| | `GET / POST /api/auth/subjects` | List/create subjects |
| **Schools** | `GET / POST /api/schools` | List/create schools |
| | `GET / PUT / DELETE /api/schools/{id}` | Read/update/safe-delete school |
| **Classes** | `GET / POST /api/classes` | List/create classes |
| | `PUT / DELETE /api/classes/{id}` | Update/safe-delete class |
| **Students** | `GET /api/students?classId=&includeArchived=&search=` | List/filter/search students |
| | `GET / PUT / DELETE /api/students/{id}` | Read/update/delete student |
| | `POST /api/students` | Manually create student |
| | `PATCH /api/students/{id}/archive?archived=` | Archive/restore student |
| **Academic Structure** | `GET /api/academic/years` | List school years with nested semesters, exams, sub-exams, activities |
| | `POST /api/academic/years?startYear=&endYear=` | Create school year with 2 default semesters |
| | `PUT /api/academic/years/{id}/semester-weights` | Update synced semester weights ($\le 100\%$) |
| | `POST /api/academic/years/{id}/semesters` | Add semester |
| | `DELETE /api/academic/semesters/{id}` | Safe-delete semester |
| | `PUT /api/academic/semesters/{id}/structure` | Update GPA split, exams, sub-exams, activities, weights, inverse flags, max scores |
| | `GET / POST /api/academic/semesters/{id}/exams` | List/add exam |
| | `DELETE /api/academic/exams/{id}` | Safe-delete exam |
| | `POST /api/academic/exams/{id}/sub-exams` | Add sub-exam |
| | `DELETE /api/academic/sub-exams/{id}` | Safe-delete sub-exam |
| | `GET / POST /api/academic/activity-types` | List/create activity types |
| | `GET / POST /api/academic/semesters/{id}/activities` | List/add activity |
| | `DELETE /api/academic/activities/{id}` | Safe-delete activity |
| **Grades** | `GET /api/academic/classes/{classId}/grades` | List all grades for a class |
| | `GET /api/academic/students/{studentId}/grades` | List all grades for a student |
| | `PUT /api/academic/grades` | Upsert/clear single grade |
| | `PUT /api/academic/grades/bulk` | Atomic partial Excel-like bulk save/clear |
| | `DELETE /api/academic/grades/{gradeId}` | Delete single grade |
| | `DELETE /api/academic/assessments/{id}/grades` | Clear all grades for an assessment (unblocks deletion) |
| **Grading & Profiles** | `GET / PUT /api/grading/config` | Read/update default grading config |
| | `GET /api/grading/classes/{classId}/semesters/{semesterId}/statistics` | Class stats, rankings, Top 3, Struggling 3 |
| | `GET /api/grading/students/{studentId}/profile?semesterId=` | Full student profile & semester/yearly performance |
| **ExcelSystem** | `POST /api/excel/import/preview` | Upload & parse `ListEleve*.xlsx` |
| | `POST /api/excel/import/confirm` | Persist parsed classes & students |
| | `GET /api/excel/export/classes/{classId}/semesters/{semesterId}` | Download Massar-compatible `export_notesCC_*.xlsx` |

---

## 7. Bugs Found & Fixed During Final Audit

1. **Missing `gradeRepo` field in `ExcelIntegrationService.java`** — caught during fresh `rm -rf Backend/target && mvn -o test-compile`; fixed by injecting `private final GradeRepo gradeRepo;`.
2. **Pre-existing `studapp.grading_configs` schema mismatch** — added `exam_weight_percent` (`DEFAULT 50.00`) and migrated `activity_weight` from `2.00` to `50.00`.
3. **Unchecked FK deletes returning HTTP 500** — added `409 Conflict` checks in `ClassEntityService.delete` (students check + professor join cleanup) and `SchoolService.removeEntity` (classes check), plus blank/duplicate name validation in `SchoolService.updateEntity`.
4. **Archived student profiles losing history** — extracted `computeSingleStudentResult` and added `computeArchivedStudentSemesterResult` in `GradingService.java` so archived students retain full semester & yearly performance data without affecting active rankings.
5. **Massar export ungraded cells & absent flags** — updated `ExcelIntegrationService.exportClassNotesCC` to leave ungraded cells blank instead of forcing `0.00`, and to export `exam1Absent`, `exam2Absent`, `activitiesAbsent`, and `remarks`.
6. **GradesPage bugs** — replaced bare fragments with keyed `<Fragment>` elements, scoped unsaved drafts per `classId:semesterId`, added a `Discard` button, added client-side `[0, max]` score validation (never `> 20`), added a Semester selector, and upgraded Export to fetch-with-error-handling so failures show a banner instead of downloading an error response.
7. **OnboardingWizard slider updates** — replaced multi-`forEach` state updates with single atomic `setSemesters((prev) => ...)` helpers.
8. **UserProfilePage Class CRUD** — added inline Create, Edit, and Delete controls for classes directly in the "Classes Taught" section.
9. **App.jsx student editing** — preserved `archived` flag when editing an existing student.

---

## 8. Verification Results

| Suite | Result | Details |
| --- | --- | --- |
| Backend Fresh Compile | **PASS** | `rm -rf Backend/target && mvn -o -Daether.syncContext.named.factory=noop test-compile` — 59 main + 4 test Java sources compiled cleanly |
| Java Unit Tests | **10 / 10 PASS** | `GradingServiceTest` (6), `PasswordUtilTest` (2), `DtoSerializationTest` (2) |
| Live E2E Suite vs PostgreSQL `studapp` | **10 / 10 PASS** | Verified live boot, School CRUD + 409/400, Class CRUD + 409, StudentDTO manual add (omitted `archived`), bulk partial grades + score cap `<=20`, 409 safe deletion on graded exam/sub-exam/activity, 400 min-2 semesters, active & archived student profiles, Top 3 / Struggling 3 stats, Massar `.xlsx` export (`NotesCC` + hidden `Data` + `#1#`/`#4#`), and `/api/auth/onboarding` + PBKDF2 login. All synthetic test records cleaned up afterward. |
| Python ExcelSystem (`pytest`) | **4 / 4 PASS** | `test_parse_real_list_eleve_file`, `test_duplicate_and_invalid_detection`, `test_export_massar_notes_cc_and_validation`, `test_export_rejects_out_of_range_scores` |
| Frontend Lint & Build | **PASS** | `npm run lint` (0 warnings, 0 errors), `npm run build` (`dist/` built cleanly in 250ms) |

**Database state after cleanup (`studapp`):** 322 students, 9 classes, 1 school, 1 professor, 1 subject, 4 activity types, 1 migrated `grading_configs` row (`50.00 / 50.00`), 0 test records.

---

## 9. Running Locally

```bash
# 1. Backend (PostgreSQL database 'studapp' running on localhost:5432)
cd Backend
./mvnw spring-boot:run

# 2. Frontend
cd Frontend
npm install
npm run dev
```

> **Note:** In offline environments where `maven-surefire-plugin:3.5.6` or `maven-clean-plugin:3.5.0` lack transitive plugin dependencies in `~/.m2/repository`, run `./mvnw test` once online to finish caching Maven plugin jars.
