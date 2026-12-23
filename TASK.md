# Task: Full-Stack Rebuild — Moroccan Student Management Web Application

You have full permission to inspect, modify, create, delete, and run commands across the workspace (`backend/`, `frontend/`, root files, etc.), **with one strict exception**: do **NOT** modify any files inside `Ressources/`.

## 1. Context & Objective
This is a hackathon project: a student management web application designed to help Moroccan teachers manage their students, classes, assessments, grades, and Massar-compatible imports/exports.

Your task is to **rebuild the entire application from the ground up** (both backend and frontend) using the existing React auth page as the starting aesthetic/entry point and the SRS/page specification documents as the functional baseline.

## 2. Source Materials & Authority
Inspect the following before writing code:
- `Ressources/srs.md` and all SRS PDFs/documents in `Ressources/` — **Authoritative** for domain rules, data integrity, privacy, grading formulas, database/ERD diagrams, and use-case diagrams.
- `Ressources/student_management_system_page_specification.md` — **Baseline** for page inventory, navigation, and workflow separation (e.g., Statistics, AI Assistant, Subjects, Import Validation, Class Details).
- HTML prototype in `Ressources/` — Interaction and visual guidance.
- `frontend/` — Existing ReactJS app containing the initial auth page.
- `backend/` — Previous FastAPI setup attempt (note: contains broken/typo'd boilerplate such as `albemic/` and `albemic.ini` alongside `alembic/`). Clean this up and rebuild cleanly.

## 3. Mandatory Technology Stack
Ignore any conflicting backend/database technologies mentioned in the original SRS (e.g., Spring Boot, H2)—those are from a previous project whose idea was adapted for this hackathon. You **must** use:
- **Frontend:** ReactJS (existing Vite setup in `frontend/`)
- **Backend:** Python with FastAPI (in `backend/`)
- **Database:** PostgreSQL (use SQLAlchemy + Alembic with proper migrations)

## 4. Implementation Rules & Conflict Resolution
1. **Do NOT edit anything in `Ressources/`.**
2. **Resolve conflicts pragmatically:** If you encounter any conflict between the SRS documents, the page specifications, or the prototype, choose the best technical/UX option for a functional, cohesive hackathon MVP.
3. **Document all decisions:** Create or update a separate file at the root directory (e.g., `DECISIONS_AND_EDITS.md` or update `IMPLEMENTATION_NOTES.md`) explaining:
   - Every conflict resolved and *why* you chose that approach.
   - Any critical additions, schema adjustments, or assumptions made to make the app work end-to-end.
   - Clear local setup instructions (PostgreSQL DB setup, `.env` variables, backend/frontend run commands, and migrations).
4. **Clean up & standardize:** Fix the broken `backend/` structure (including removing/replacing the misspelled `albemic` files), wire up proper CORS, authentication, Pydantic schemas, SQLAlchemy models, Alembic migrations, and automated tests.
5. **Respect domain constraints:** Enforce data integrity, authentication on all student/teacher data endpoints, and accurate grading calculations (never silently treat missing/blank grades as `0` or divide by zero).

## 5. Execution Permissions & Deliverables
You have full permission to:
- Install dependencies (`pip`/`npm`), run database migrations, run linters/builds (`npm run build`), and execute test suites (`pytest`).
- Add any critical architectural improvements needed for a polished, working application.
- Create/replace files anywhere outside `Ressources/`.
- If something can't run becuase of a missing dependency, you have the persmission to install it.

Begin by inspecting `Ressources/`, `frontend/`, and `backend/` to map the exact requirements, then execute the full rebuild and verify both backend tests and frontend build pass before concluding.
