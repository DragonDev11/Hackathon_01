# SOFTWARE REQUIREMENTS SPECIFICATION
## Student Management System

**Project:** Student Management System for Moroccan Teachers  
**Document:** Final Project Requirements – Version 2.0  
**Status:** Proposed final specification  
**Development period:** 3 months  
**Primary users:** Moroccan teachers  
**Application type:** Locally hosted web application

---

# 1. Introduction

## 1.1. Project Overview

The Student Management System is a locally hosted web application designed to simplify and centralize student management for teachers in the Moroccan education system.

Teachers currently rely heavily on Excel documents to manage student lists, record assessment marks, calculate grades, and prepare academic results. These workflows can be time-consuming and vulnerable to human error, duplicate records, inconsistent calculations, and data loss.

The proposed application will provide a centralized environment in which teachers can:

- Set up their teaching subjects and classes.
- Import student information from Massar Excel documents.
- Validate and manage student records.
- Enter and modify assessment marks.
- Automatically calculate academic results according to defined grading rules.
- View class and student performance statistics.
- Export results into a Massar-compatible Excel format.
- Use an AI-powered assistant to understand class performance and identify trends.

The application will prioritize correctness, usability, data privacy, and reliable local data storage.

## 1.2. Project Objectives

The main objectives are:

1. Reduce the time required to manage student information and academic results.
2. Minimize errors during student registration, mark entry, and grade calculation.
3. Eliminate unnecessary manual Excel operations.
4. Provide reliable and persistent storage of student academic information.
5. Make academic performance easier to understand through statistics and visualizations.
6. Provide an AI assistant that explains performance trends using verified system statistics.

## 1.3. Project Scope

The application will be organized into three development priorities.

### Priority 1 – Core Student Management Workflow

This priority represents the essential functionality of the application.

- Teacher account setup and authentication.
- Subject initialization.
- Class selection and management.
- Massar Excel import.
- Student data parsing and validation.
- Import preview and confirmation.
- Student creation, editing, archiving, and deletion.
- Assessment and mark management.
- Automatic grading and recalculation.
- Massar-compatible Excel export.

### Priority 2 – Statistics and Dashboard

This priority provides useful information about academic performance.

- Class averages.
- Individual student performance.
- Assessment comparisons.
- Student rankings.
- Statistical visualizations.
- Performance summaries.

### Priority 3 – AI Performance Assistant

This priority introduces AI-powered analysis.

- Natural-language questions about class performance.
- Explanations of calculated academic statistics.
- Identification of performance trends.
- Identification of students or subjects requiring attention.
- Contextual answers based on data calculated by the application.

The AI assistant is an additional analytical feature. It must not replace the application's official grading calculations.

---

# 2. Users and Operating Environment

## 2.1. Primary User

The initial version targets one user per installation: a teacher.

The teacher is responsible for:

- Configuring the application.
- Managing subjects and classes.
- Importing student information.
- Managing student records.
- Recording assessment marks.
- Reviewing calculated results.
- Exporting academic results.
- Consulting statistics and AI-generated explanations.

Student accounts and student access to academic information are outside the initial project scope.

## 2.2. Operating Environment

| Requirement | Specification |
|---|---|
| Device | Desktop computer or laptop |
| Operating system | Linux, Windows, or macOS, subject to deployment testing |
| Browser | Modern web browser |
| Internet | Not required for core functionality |
| Deployment | Locally hosted application |
| Database | Local PostgreSQL database |
| Interface | Responsive web interface |
| Languages | French, Arabic, and English |

## 2.3. Assumptions

- Users are teachers familiar with the general structure of Massar Excel documents.
- The teacher has access to the Excel documents required for importing and exporting student information.
- The initial application is intended for individual teacher use.
- The application will operate locally.
- The Massar import and export formats will be validated against representative real Excel files.

---

# 3. Functional Requirements

## 3.1. Authentication and Initial Setup

**FR-01 – User Registration and Initialization**

The application shall allow the teacher to initialize their account during the first launch.

The initial setup shall collect the information required to configure the teacher's workspace.

**FR-02 – Authentication**

The application shall provide a login system to prevent unauthorized access to locally stored academic information.

**FR-03 – Password Security**

The application shall store passwords using a secure password-hashing algorithm. Plain-text passwords must never be stored.

The password shall satisfy the following minimum requirements:

- At least eight characters.
- At least one uppercase letter.
- At least one lowercase letter.
- At least one digit.
- At least one special character.

**FR-04 – Subject Initialization**

The teacher shall be able to create and configure the subject they teach.

Subject information shall include, at minimum:

- Subject name.
- Relevant academic information required by the application.

**FR-05 – Class Selection and Management**

The teacher shall be able to select and manage the classes assigned to them.

The application shall associate students, assessments, marks, and results with the appropriate class and subject.

---

## 3.2. Student Import from Massar Excel Documents

**FR-06 – Excel File Upload**

The teacher shall be able to upload a Massar Excel document through a dedicated interface.

**FR-07 – Excel Document Parsing**

The application shall automatically read and extract student information from the uploaded Excel document.

**FR-08 – Document Structure Validation**

The application shall verify that the uploaded document contains the required columns and supported data formats.

The validation process shall identify:

- Missing required columns.
- Incorrect data formats.
- Missing mandatory student information.
- Invalid student records.
- Duplicate student records.

**FR-09 – Duplicate Detection**

The application shall detect duplicate students within the imported document and duplicates already present in the selected class or database.

A unique student identifier, such as the Massar student code when available, shall be used as the primary matching criterion.

**FR-10 – Import Error Reporting**

The application shall provide understandable validation messages identifying the records and fields containing errors.

**FR-11 – Import Preview**

Before saving imported information, the application shall display a preview of the parsed student records.

The preview shall distinguish between:

- Valid records.
- Invalid records.
- Duplicate records.
- Records requiring correction.

**FR-12 – Import Confirmation**

The teacher shall be able to confirm or reject the import.

The application shall not permanently save imported student records before teacher confirmation.

**FR-13 – Import Persistence**

After confirmation, valid student records shall be saved to the database and associated with the selected class.

The application shall prevent invalid or duplicate records from being silently inserted.

---

## 3.3. Student Management

**FR-14 – Student Creation**

The teacher shall be able to manually add a student through a dedicated form.

**FR-15 – Student Editing**

The teacher shall be able to modify existing student information.

**FR-16 – Student Deletion**

The teacher shall be able to delete a student.

The application shall warn the teacher that deleting a student may also delete their associated academic history.

Deletion shall require explicit confirmation.

**FR-17 – Student Archiving**

The teacher shall be able to archive a student.

Archived students shall no longer be included in active class calculations and rankings, while their academic history shall remain stored.

**FR-18 – Student Profile**

The application shall provide a student profile containing relevant personal and academic information.

**FR-19 – Student Search and Filtering**

The application shall provide search and filtering capabilities to find students using available information such as name, identifier, and class.

---

## 3.4. Academic Structure and Assessments

**FR-20 – Semester Management**

The teacher shall be able to manage academic semesters.

The default configuration shall contain two semesters.

The application shall not allow fewer than two semesters.

**FR-21 – Exam Management**

The teacher shall be able to add and delete exams within a semester.

The default configuration shall contain one exam per semester.

The application shall not allow fewer than one exam per semester.

**FR-22 – Assessment Management**

The application shall associate assessments with the relevant semester, class, subject, and students.

**FR-23 – Mark Entry**

The teacher shall be able to enter marks for each student and assessment.

**FR-24 – Mark Editing**

The teacher shall be able to edit previously entered marks.

**FR-25 – Mark Validation**

The application shall validate marks before saving them.

The system shall reject marks outside the permitted range for the corresponding assessment.

---

## 3.5. Automatic Grading System

**FR-26 – Automatic Grade Calculation**

The application shall automatically calculate:

- Exam totals.
- Integrated Activities Total (IAT).
- Semester GPA.

Calculations shall follow the grading rules defined in this specification.

### 3.5.1. Exam Total

For each student and exam:

\[
ET_s = \frac{OE_s + IE_s}{2}
\]

Where:

- \(ET_s\): Exam total for student \(s\).
- \(OE_s\): Official exam mark.
- \(IE_s\): Integrated exam mark.

Both marks must be between 0 and 20.

Therefore:

\[
0 \leq ET_s \leq 20
\]

### 3.5.2. Participation Score

The participation score is normalized according to the highest participation score in the class:

\[
P_s = \max\left(\min\left(
\frac{5 \times score_s}{score_{max}},5
\right),0\right)
\]

Where:

- \(score_s\): Student's participation score.
- \(score_{max}\): Highest participation score in the class.
- \(P_s\): Normalized participation score.

The resulting participation score is between 0 and 5.

### 3.5.3. Behavior, Absence, and Notebook Scores

The behavior, absence, and notebook scores are calculated using:

\[
B_s = \max\left(5-\frac{5 \times score_s}{score_{max}},0\right)
\]

The same calculation applies to absence and notebook scores.

Each resulting score is between 0 and 5.

These calculations normalize the student's score against the highest score in the class, then scale it to a maximum of five.

### 3.5.4. Integrated Activities Total

The Integrated Activities Total is calculated as:

\[
IAT_s = P_s+B_s+A_s+N_s
\]

Where:

- \(P_s\): Participation.
- \(B_s\): Behavior.
- \(A_s\): Absence.
- \(N_s\): Notebook.

Therefore:

\[
0 \leq IAT_s \leq 20
\]

### 3.5.5. Semester GPA

The semester GPA is calculated as:

\[
GPA_s =
\frac{
2 \times IAT_s+\sum_{i=1}^{n}ET_{i,s}
}{
n+1
}
\]

Where:

- \(GPA_s\): Semester GPA of student \(s\).
- \(IAT_s\): Integrated Activities Total.
- \(ET_{i,s}\): Exam total for exam \(i\).
- \(n\): Number of exams in the semester.

The number of exams must satisfy:

\[
n \geq 1
\]

The resulting GPA must be between 0 and 20.

### 3.5.6. Calculation Rules

The application shall:

- Apply the same grading rules consistently to all active students in the relevant class.
- Recalculate affected results whenever a relevant mark is modified.
- Recalculate normalized scores when the class maximum changes.
- Recalculate semester GPAs when an exam is added, removed, or modified.
- Preserve sufficient underlying assessment data to reproduce calculated results.
- Display results using a consistent rounding policy.

**Important edge case:** The original formula does not define what happens when the highest score for a category is zero. The implementation must handle this explicitly and consistently. Such a case must not cause division by zero or produce an invalid result. The chosen rule must be confirmed with the project stakeholders before implementation.

**FR-27 – Automatic Recalculation**

Whenever a relevant mark or assessment configuration changes, the application shall automatically update the affected calculated results.

**FR-28 – Calculation Consistency**

The application shall use the same grading rules when displaying results, calculating statistics, and preparing exports.

**FR-29 – Formula Configuration**

The initial version shall use the default grading formulas defined in this specification.

Advanced formula configuration may be introduced later, provided that it does not compromise the correctness or consistency of existing results.

---

## 3.6. Massar-Compatible Excel Export

**FR-30 – Export Results**

The teacher shall be able to export all relevant student results for a selected class and semester into an Excel document compatible with the required Massar format.

**FR-31 – Export Validation**

Before generating the file, the application shall verify:

- Required columns.
- Required student information.
- Correct data formats.
- Valid calculated marks.
- Completeness of required results.

**FR-32 – Export Preview**

Before downloading the document, the application shall display a preview of the information that will be exported.

**FR-33 – Export Generation**

After validation and confirmation, the application shall generate the Excel document.

The generated file shall preserve the required column structure and data formats of the target Massar template.

**FR-34 – Export Error Reporting**

If validation fails, the application shall explain which information must be corrected before export.

**Compatibility condition:** Exact Massar compatibility must be verified using representative official or teacher-provided templates. The application must not claim compatibility with every Massar document format without testing.

---

# 4. Statistics and Dashboard

## 4.1. General Requirements

**FR-35 – Statistical Dashboard**

The application shall provide a dedicated dashboard displaying academic performance statistics.

The dashboard shall allow the teacher to select a class, subject, and relevant semester.

## 4.2. Class Statistics

**FR-36 – Class Average**

The application shall calculate and display the average GPA of the selected class.

The average shall be calculated using the applicable active student records with valid results.

**FR-37 – Class Performance Distribution**

The dashboard shall provide a visual representation of the distribution of student results.

**FR-38 – Student Ranking**

The application shall rank active students according to their calculated overall score for the selected academic period.

## 4.3. Individual Student Statistics

**FR-39 – Student Performance**

The application shall display relevant academic performance information for an individual student.

This may include:

- Semester GPA.
- Exam results.
- Integrated Activities Total.
- Performance evolution.
- Comparison between assessments.

## 4.4. Assessment Comparisons

**FR-40 – Assessment Comparison**

The application shall allow the teacher to compare results between assessments.

The comparison shall help identify differences in student and class performance across exams.

## 4.5. Visualizations

**FR-41 – Statistical Charts**

The dashboard shall present information using understandable visualizations, including:

- Bar charts for assessment comparisons.
- Line charts for performance evolution.
- Distribution charts for class results.
- Tables for detailed student rankings.

All visualizations shall be based on calculated data stored or retrieved by the application.

---

# 5. AI Performance Assistant

## 5.1. Purpose

**FR-42 – AI Assistant**

The application shall provide an AI-powered assistant that helps teachers understand academic performance and interpret statistical information.

The assistant shall use calculated statistics from the application as its source of information.

It shall not independently calculate or modify official academic grades.

## 5.2. Natural-Language Questions

**FR-43 – Ask Questions About Class Performance**

The teacher shall be able to ask questions in natural language about the selected class and academic period.

Examples of supported questions:

- What is the general performance of this class?
- Which assessment had the lowest class average?
- How has the class performance changed between assessments?
- Which students have experienced a decline in their results?
- What are the main performance trends in this class?

## 5.3. Performance Explanations

**FR-44 – Explain Statistical Results**

The assistant shall provide understandable explanations based on verified application statistics.

Answers should be clear, concise, and relevant to the selected class and semester.

## 5.4. Trend Identification

**FR-45 – Identify Performance Trends**

The assistant shall help identify patterns such as:

- Improvement in class averages.
- Declining assessment performance.
- Differences between assessment results.
- Significant variations in student performance.

The assistant shall distinguish observed data from possible explanations. It must not present unsupported assumptions as facts.

## 5.5. AI Data Restrictions

**FR-46 – Grounded Responses**

The assistant shall use only relevant statistics supplied by the application.

It shall not invent student results, class averages, or assessment information.

If the required information is unavailable, the assistant shall clearly indicate that it cannot answer reliably.

**FR-47 – No Modification of Official Grades**

The AI assistant shall not modify marks, grading formulas, student records, or official calculated results.

**FR-48 – Student Data Privacy**

Personal student information shall not be sent to an external AI service unless strictly necessary and explicitly authorized.

The initial implementation should send only the minimum required aggregated or anonymized statistics.

Student names, Massar identifiers, birth dates, and other directly identifying information should not be included in AI requests.

**FR-49 – AI Availability**

Core student management, grading, statistics, and Excel functionality shall remain usable without an internet connection.

The AI assistant may require an internet connection if it uses an external AI API.

If the AI service is unavailable, the rest of the application shall continue operating normally.

**FR-50 – AI Usage Transparency**

The interface shall indicate when a response is generated by the AI assistant and shall remind the teacher that explanations are analytical support, not official academic decisions.

---

# 6. Non-Functional Requirements

## 6.1. Security

**NFR-01 – Password Protection**

Passwords shall be securely hashed before storage.

**NFR-02 – Local Data Protection**

Access to the application and locally stored academic information shall be restricted to the authenticated teacher.

**NFR-03 – API Key Protection**

External AI service credentials shall remain on the backend and shall never be exposed in the React frontend or public source-code repository.

**NFR-04 – Input Validation**

The backend shall validate incoming data before processing or saving it.

**NFR-05 – File Validation**

Uploaded Excel documents shall be checked before processing. The application shall reject unsupported or invalid files and handle processing errors safely.

## 6.2. Usability

**NFR-06 – Simple Interface**

The user interface shall be simple, consistent, and easy to understand.

**NFR-07 – User Feedback**

The application shall provide clear feedback for successful operations, validation failures, and unexpected errors.

**NFR-08 – Language Support**

The application shall support French, Arabic, and English.

Arabic support shall include right-to-left interface direction where appropriate.

**NFR-09 – Responsive Layout**

The interface shall adapt to common desktop and laptop screen sizes.

## 6.3. Maintainability

**NFR-10 – Modular Architecture**

The application shall be organized into independent functional modules to facilitate future development.

**NFR-11 – Clean Code**

The code shall follow clear naming conventions and consistent development practices.

**NFR-12 – Documentation**

Important components, business rules, and non-obvious implementation decisions shall be documented.

## 6.4. Testability and Reliability

**NFR-13 – Single Responsibility**

Functions and modules shall have clearly defined responsibilities.

**NFR-14 – Predictable Behavior**

Functions shall produce predictable results and avoid unnecessary dependence on global state.

**NFR-15 – Automated Testing**

Critical business logic shall be covered by automated tests.

This includes:

- Excel validation.
- Duplicate detection.
- Mark validation.
- Grading calculations.
- Automatic recalculation.
- Statistical calculations.
- Export validation.

**NFR-16 – Data Persistence**

Student information, academic records, and application configuration shall remain stored after the application is closed and restarted.

**NFR-17 – Error Handling**

The application shall handle invalid inputs, database errors, and file-processing failures without silently corrupting stored data.

---

# 7. Technical Architecture

## 7.1. Architecture Overview

The application shall follow a **modular monolithic architecture**.

The frontend and backend shall be separated, but the backend shall remain a single application organized into logical modules.

This approach is intended to provide a balance between maintainability, development speed, and implementation complexity.

## 7.2. Technology Stack

| Layer | Selected Technology | Responsibility |
|---|---|---|
| Frontend | React | User interface |
| Frontend tooling | Vite | Development and build tooling |
| Frontend language | JavaScript | Frontend application logic |
| Styling | Tailwind CSS | Interface styling |
| Charts | Recharts | Statistical visualizations |
| Backend | Python + FastAPI | REST API and business logic |
| Database | PostgreSQL | Persistent data storage |
| ORM | SQLAlchemy 2 | Database interaction |
| Migrations | Alembic | Database schema changes |
| Validation | Pydantic | Request and data validation |
| Excel processing | OpenPyXL | Excel import and export |
| AI integration | OpenAI API | Performance explanations |
| Testing | Pytest | Backend automated tests |
| Version control | Git + GitHub | Source-code management |

## 7.3. Backend Organization

The backend shall be separated into logical modules.

Proposed organization:

```text
backend/
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   └── security.py
│   │
│   ├── database/
│   │   ├── connection.py
│   │   └── base.py
│   │
│   ├── models/
│   │   ├── student.py
│   │   ├── class_room.py
│   │   ├── subject.py
│   │   └── assessment.py
│   │
│   ├── schemas/
│   ├── api/
│   │   └── routes/
│   │
│   ├── services/
│   │   ├── student_service.py
│   │   ├── grading_service.py
│   │   ├── excel_service.py
│   │   ├── statistics_service.py
│   │   └── ai_service.py
│   │
│   └── tests/
│
├── alembic/
├── requirements.txt
└── .env.example
```

This structure is a proposed organizational guideline. The final implementation may adapt it when necessary while preserving separation of responsibilities.

## 7.4. Main Request Flow

The application shall follow this general request flow:

1. The React frontend sends an HTTP request to the backend.
2. FastAPI receives the request.
3. Pydantic validates the incoming data.
4. The relevant service executes the required business logic.
5. SQLAlchemy communicates with PostgreSQL when database access is needed.
6. The backend returns a structured response.
7. React updates the interface.

Excel processing shall be performed inside the backend using OpenPyXL.

AI requests shall also be handled by the backend. The frontend shall never communicate directly with the external AI service using a secret API key.

## 7.5. Database

PostgreSQL shall be the primary database.

The database shall store the information required for:

- Teacher account and configuration.
- Subjects.
- Classes.
- Students.
- Semesters.
- Exams and assessments.
- Student marks.
- Calculated academic results where appropriate.
- Application settings.

The database design shall maintain relationships between academic entities and prevent inconsistent or duplicate records.

---

# 8. Data and Business Rules

## 8.1. Student Identification

Each student shall have a stable identifier within the application.

When available, the Massar student code shall be used to help identify students and prevent duplicate registrations.

## 8.2. Class Membership

Each active student shall belong to the appropriate class.

Archived students shall be excluded from active calculations and rankings.

## 8.3. Academic Records

Marks shall be associated with the corresponding student, assessment, semester, class, and subject.

## 8.4. Recalculation

A change to any relevant mark shall trigger recalculation of the affected results.

A change to a class maximum in a normalized category shall trigger recalculation of all affected students in that class and academic context.

## 8.5. Consistent Results

The same grading logic shall be used by:

- Student result pages.
- Class statistics.
- Student rankings.
- Excel exports.
- AI performance analysis inputs.

## 8.6. Data Integrity

Import and editing operations shall not silently overwrite existing student records or academic history.

The teacher shall receive clear information when an operation may affect existing data.

---

# 9. Minimum Viable Product and Priorities

The following priorities define the implementation order.

## Priority 1 – Core Workflow

The following features are mandatory for the initial usable application:

- Teacher initialization and login.
- Subject initialization.
- Class selection.
- Massar Excel upload and parsing.
- Import validation and duplicate detection.
- Import preview and confirmation.
- Manual student creation and editing.
- Student archiving and deletion.
- Student search and filtering.
- Semester and exam management.
- Mark entry and editing.
- Automatic grading.
- Automatic recalculation.
- Excel export validation.
- Export preview.
- Massar-compatible Excel generation.
- Persistent local database storage.

## Priority 2 – Dashboard and Statistics

The following features are required for the demonstration and evaluation:

- Class averages.
- Student performance statistics.
- Student rankings.
- Assessment comparisons.
- Performance distribution.
- Statistical charts.
- Student performance evolution.

## Priority 3 – AI Performance Assistant

The following features provide the AI differentiation:

- Natural-language questions about class performance.
- Statistical explanations.
- Trend identification.
- Grounded answers using application data.
- Privacy-conscious data transmission.
- Graceful handling of AI service unavailability.

---

# 10. Acceptance Criteria

The project shall be considered functionally complete when the following scenarios can be demonstrated successfully.

## 10.1. Core Workflow Acceptance

**AC-01 – Initial Setup**

A teacher can initialize the application, create an account, log in, configure a subject, and select a class.

**AC-02 – Student Import**

The teacher can upload a supported Massar Excel document and the application correctly extracts the expected student information.

**AC-03 – Import Validation**

The application identifies missing fields, invalid records, and duplicates and displays understandable error messages.

**AC-04 – Import Confirmation**

The teacher can inspect the import preview and confirm or reject the operation before records are saved.

**AC-05 – Student Management**

The teacher can create, edit, archive, delete, search, and view student records.

**AC-06 – Mark Management**

The teacher can enter and edit assessment marks, and invalid marks are rejected.

**AC-07 – Grading Accuracy**

The application produces correct results according to the defined grading formulas and approved edge-case rules.

**AC-08 – Automatic Recalculation**

Changing a relevant mark updates all affected calculated results.

**AC-09 – Excel Export**

The teacher can preview, validate, and generate a results file that matches the agreed Massar template.

**AC-10 – Data Persistence**

Closing and reopening the application does not cause previously saved academic information to disappear.

## 10.2. Dashboard Acceptance

**AC-11 – Class Statistics**

The dashboard displays correct class averages and student rankings.

**AC-12 – Assessment Comparisons**

The teacher can compare results across assessments.

**AC-13 – Visualizations**

Charts display values consistent with the underlying calculated statistics.

## 10.3. AI Acceptance

**AC-14 – Performance Questions**

The teacher can ask a question about a selected class and receive an answer based on actual application statistics.

**AC-15 – Trend Explanations**

The assistant can identify and explain trends that are supported by the supplied data.

**AC-16 – Reliability and Privacy**

The assistant does not invent statistics, modify official grades, or unnecessarily transmit identifiable student information.

**AC-17 – Offline Core Functionality**

The application continues to support its core workflow when the external AI service or internet connection is unavailable.

---

# 11. Out of Scope for the Initial Version

To keep the project achievable within the three-month development period, the following features are not part of the initial mandatory scope:

- Student accounts and student login.
- Student access to academic results.
- Multiple teacher accounts sharing one installation.
- Cloud synchronization.
- Mobile applications.
- Advanced report generation.
- Advanced configurable Excel layouts.
- Arbitrary custom grading formulas.
- AI-based automatic grade calculation.
- AI modification of student records.
- AI-generated official academic decisions.

These features may be considered in future versions.

---

# 12. Risks and Constraints

## 12.1. Excel Format Variations

Different Excel templates or changes in Massar document structure may cause import and export failures.

**Mitigation:** Test using representative files and implement explicit validation before processing.

## 12.2. Grading Formula Ambiguities

Some edge cases are not fully specified in the original formulas.

**Mitigation:** Agree on the missing rules before implementing the grading engine and cover them with automated tests.

## 12.3. Student Data Privacy

Academic records contain sensitive personal information.

**Mitigation:** Keep the core data locally stored, restrict access, and minimize information transmitted to external services.

## 12.4. AI Reliability

AI responses may be incomplete or misleading.

**Mitigation:** Supply verified statistics, restrict the assistant to analytical explanations, and clearly communicate uncertainty.

## 12.5. Development Time

The application contains several substantial modules.

**Mitigation:** Follow the three development priorities and complete the core workflow before investing significant time in AI integration.

---

# 13. Decisions Requiring Stakeholder Confirmation

The following points must be confirmed before the relevant implementation begins.

1. **Technology constraints:** The original SRS specifies React, Java/Spring Boot, and H2. The revised project proposes React, Python/FastAPI, and PostgreSQL. Confirm that the organizers and project stakeholders accept this change.

2. **Runtime AI permission:** The original SRS defines restrictions on AI use during development but does not explicitly establish whether an external AI service may be integrated into the final running application. Confirm that the AI performance assistant is permitted.

3. **Massar templates:** Obtain representative import and export Excel documents and confirm the exact required columns, formats, and expected output.

4. **Zero maximum score:** Confirm how normalized participation, behavior, absence, and notebook scores should be handled when the highest score in the class is zero.

5. **Missing marks:** Confirm whether a missing assessment mark should block GPA calculation, be treated as zero, or be marked as pending.

6. **Student deletion:** Confirm whether permanent deletion should remove academic history immediately or whether a recoverable deletion mechanism is preferred.

7. **Grading precision:** Confirm the rounding policy and the expected number of decimal places for displayed and exported results.

8. **Offline deployment:** Confirm whether the application must be installable and usable entirely on a teacher's computer without an external server.

---

# 14. Conclusion

The Student Management System aims to replace fragmented Excel-based student management workflows with a centralized, reliable, and easy-to-use application.

The project will be developed around three priorities:

1. **Core workflow:** Correct student management, Excel processing, assessment management, grading, and export.
2. **Statistics:** Clear and useful visualizations of student and class performance.
3. **AI differentiation:** An assistant capable of explaining academic trends using verified application statistics.

The main principle guiding development is that **the core application must remain reliable and useful independently of AI**.

Official academic calculations must always be deterministic, reproducible, and testable. AI is intended to help teachers understand the results, not replace the grading system or the teacher's judgment.

The proposed architecture uses React, FastAPI, and PostgreSQL in a modular monolithic design, with OpenPyXL for Excel processing and an optional external AI integration.

The final objective is to deliver a functional, maintainable, privacy-conscious application that addresses a real need in the Moroccan education system.

# Note:
`ListEleve_20240408.xlsx` is the file imported from Massar that would be parsed using the parser.py and integrated to the database \
`export_notesCC_3APIC-1_0033.xlsx` is how the exported excel documents should look like
