# Implementation decisions and local setup

## Source conflicts and choices

- The page specification is the navigation baseline. Its dashboard, class details, student profile, subjects, assessments, mark entry, Excel import/validation, results/export, statistics, AI assistant, and settings responsibilities are present in the app. The prototype supplied in the workspace is under `prototype/` rather than `Ressources/`; it informed the layout and interaction flow. The existing React auth page informed the login aesthetic.
- The SRS mentions Spring Boot/H2 in one section, but this build follows the requested React, FastAPI, PostgreSQL, SQLAlchemy, and Alembic stack.
- The PDF class diagram's Professor/School/SchoolYear/Grade/ActivityType entities map to the single local Teacher account, Classroom, `academic_year`, source mark rows plus deterministic result calculation, and the four fixed integrated-activity score columns. School tenancy and external links are omitted because the SRS scopes the initial installation to one local teacher and defines no external-link workflow. Student gender, birth date, and birth place from the PDF diagram and the provided Massar roster are retained as optional profile fields.
- The PDF diagram shows a one-to-one Professor-to-Subject link; the page specification calls for subject/class associations, so this build uses a many-to-many class/subject link. Each assigned subject gets its own assessment records and grade calculations. Integrated activity scores remain shared per student and semester because no subject-specific activity formula is supplied.
- The PDF use cases for authentication, class/subject setup, student add/edit/delete/archive/profile, grade add/edit/delete, and recalculation are represented. Grade totals are computed from source marks on read rather than persisted redundantly; edits/deletes immediately change result, ranking, statistic, and export responses.
- The SRS requires two semesters and at least one exam per semester. New classes are initialized with two semesters and one exam in each; the API protects those minimum counts.
- Missing exam marks and activity records remain pending. A GPA is calculated only after every exam mark pair exists and each active student has explicit activity scores. Missing data is never treated as a zero. Teachers enter zero explicitly where appropriate. Pending results do not enter averages or ranks.
- The SRS leaves behavior undefined when a normalized category maximum is zero. The prototype defines that case as a normalized component of zero; that rule is used here to prevent division by zero.
- Scores are rounded half-up to two decimals at exam-total, normalized-component, IAT, GPA, and class-average steps.
- Import supports the supplied Arabic Massar student-list workbook and common English/French headers. Export validates complete grades and Massar codes, then creates an Excel results workbook. Exact export compatibility depends on confirming the official target template; the provided notes workbook is not an official export template, so universal Massar compatibility is not claimed.
- The AI assistant is kept offline and uses deterministic summaries of calculated aggregates. It does not send student identifiers to an external service and cannot alter grades. It is an offline analytics assistant, not a connected language-model integration.
- The single-teacher-per-installation assumption means records are scoped to one local workspace. Public registration closes once the first teacher account exists.
- Subjects are linked to classes through a many-to-many association. Each class semester has a separate assessment set for every assigned subject, and marks, GPA, statistics, and exports are filtered by the selected subject. Integrated activity scores are stored per student and semester and reused in each subject GPA because the source formula does not define a subject-specific IAT. This keeps exam and GPA data from different subjects separate while applying the supplied activity formula consistently.

- The delivered interface is English. The SRS also asks for French and Arabic/RTL support; that localization remains a follow-up because adding a partial translation toggle would leave the academic workflows inconsistent across languages.

## Setup

### PostgreSQL

Install and start PostgreSQL, then create the local database and teacher role as needed. For a standard local installation:

```bash
createdb -U postgres massarai
```

The `.env.example` assumes `postgresql+psycopg://postgres:postgres@localhost:5432/massarai`. Set `DATABASE_URL` to match your installation. Set `SECRET_KEY` to a long, random value before use.

### FastAPI

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
cp .env.example .env
pip install -e ".[test]"
alembic upgrade head
uvicorn app.main:app --reload
```

The API is at `http://localhost:8000`; interactive docs are at `/docs`. The test suite uses an isolated SQLite database, so it does not require PostgreSQL to be running.

### React

In another terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

`VITE_API_URL` defaults to `http://localhost:8000/api/v1`. Core student, grading, statistics, and Excel features do not depend on an external AI service. Google Fonts are optional; system fonts are used when offline.

### Migrations

Use Alembic for schema changes. Create a revision from `backend/` with `alembic revision --autogenerate -m "describe change"`, review it, then apply it with `alembic upgrade head`. Do not use application startup to create or mutate production tables.
