# StudApp — Student Management System

A locally hosted web application for Moroccan teachers to import Massar student lists, manage students and assessments, calculate marks and GPAs automatically, view statistics, and export Massar-compatible `NotesCC` Excel workbooks.

## Stack

- **Frontend**: React 19 + Vite (`Frontend/`) — English, French, and Arabic (RTL)
- **Backend**: Java 21 + Spring Boot 4.1.1 (`Backend/`) — includes the **Java Grading Engine** (`GradingService`)
- **Database**: PostgreSQL (`Backend/src/main/resources/db/schema.sql`)
- **Excel Import/Export**: Python (`Systems/ExcelSystem/Parser/parser.py` & `Systems/ExcelSystem/Exporter/exporter.py`)

See [PROJECT_AUDIT_AND_FIXES.md](PROJECT_AUDIT_AND_FIXES.md) for the complete audit of conflicts, bugs fixed, missing files created, and remaining manual actions.

## Running Locally

### 1. Database (PostgreSQL)
Create database `studapp` (or set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`). Spring Boot auto-updates the schema on startup (`ddl-auto=update`). A reference DDL script is at `Backend/src/main/resources/db/schema.sql`.

### 2. Backend (Spring Boot)
```bash
cd Backend
./mvnw spring-boot:run
```
(Requires online Maven resolution on first run to fetch `org.postgresql:postgresql:42.7.13` and `maven-surefire-plugin:3.5.6`.)

### 3. Frontend (React + Vite)
```bash
cd Frontend
npm install
npm run dev
```

### 4. ExcelSystem (Python)
```bash
pip install -r Systems/ExcelSystem/requirements.txt
pytest Systems/ExcelSystem/tests/
```
