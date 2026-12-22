# Student Management System

## Application Page Specification

**Document type:** UI/UX and functional page specification\
**Version:** 1.0\
**Date:** 22 December 2026\
**Status:** Proposed baseline for wireframing and implementation

------------------------------------------------------------------------

## 1. Purpose of this document

This document describes the proposed pages, navigation, content, user
actions, validation rules, and expected behavior of the Student
Management System (SMS).

It is intended to be the shared reference for: - Designing the
application wireframes and visual interface. - Dividing the frontend
into pages and reusable components. - Defining the interactions between
the React frontend and FastAPI backend. - Checking that the
implementation covers the agreed project priorities. - Demonstrating the
complete teacher workflow to evaluators.

This document describes the **teacher-facing application**. It does not
replace the Software Requirements Specification (SRS), database design,
API specification, or detailed grading-policy document. Where a rule
depends on the exact Massar file format or official grading policy, it
must be confirmed against real, authorized examples and the project
stakeholders before implementation.

## 2. Product overview

The application helps a teacher manage classes, students, subjects,
assessments, marks, and academic results. It imports student information
from Excel files, validates the imported records before saving,
calculates grades using configured and verified rules, presents useful
statistics, and exports results in a Massar-compatible format.

An optional AI Performance Assistant explains trends using statistics
already calculated by the application. It must not be responsible for
calculating official marks or changing student records.

### 2.1 Main user

**Teacher** - Signs in to the application. - Selects and manages their
classes. - Imports and validates student records. - Manages student,
subject, and assessment information. - Enters marks and reviews
calculated results. - Views statistics and exports results. - Uses the
AI assistant, if enabled, to ask questions about aggregated class
performance.

The initial version assumes one main role: Teacher. If administrators or
multiple teacher roles are later required, permissions should be
specified separately rather than silently added to the first version.

### 2.2 Product priorities

  -----------------------------------------------------------------------
  Priority                Scope                   Expected outcome
  ----------------------- ----------------------- -----------------------
  P1 --- Core             Teacher setup, classes, A complete and reliable
                          Excel import and        student-management
                          validation, students,   workflow
                          subjects, assessments,  
                          marks, grading, export  

  P2 --- Demonstration    Dashboard and           Clear summaries and
  value                   statistics              visual analysis of
                                                  academic performance

  P3 --- AI               AI Performance          Understandable
  differentiation         Assistant               explanations of trends
                                                  based on verified
                                                  statistics
  -----------------------------------------------------------------------

The application must remain useful when the AI feature is unavailable.
AI is an enhancement, not a dependency of the core workflow.

## 3. Application navigation and shared layout

### 3.1 Main navigation

The authenticated application uses a persistent left sidebar on desktop
and a collapsible navigation drawer on smaller screens.

``` text
STUDENT MANAGEMENT SYSTEM

GENERAL
  Dashboard

ACADEMIC MANAGEMENT
  My Classes
  Students
  Subjects
  Assessments
  Marks Entry

DATA
  Excel Import
  Results & Export

ANALYTICS
  Statistics
  AI Assistant

ACCOUNT
  Settings
  Logout
```

### 3.2 Global application header

The header should contain: - Application name or logo. - Current
academic year, where applicable. - Current selected class, when a
class-specific page is open. - Teacher account menu. - Notifications or
status messages, if notifications are implemented. - A breadcrumb
showing the current page and its parent context.

### 3.3 Shared interface behavior

All pages should follow these conventions: - Use consistent page titles,
spacing, typography, buttons, form fields, tables, and status labels. -
Show loading indicators while data is being retrieved or saved. - Show
clear success messages after successful actions. - Show understandable
error messages and, where possible, explain how to fix the problem. -
Confirm destructive actions such as deleting a student or assessment. -
Prevent accidental loss of unsaved changes. - Provide empty states that
explain what the teacher can do next. - Support keyboard navigation and
readable contrast. - Use pagination or sensible table limits for long
lists. - Do not show fabricated or hard-coded production statistics. -
Distinguish clearly between draft, incomplete, validated, and finalized
data.

### 3.4 Class context

Where an action depends on a class, the page must make the selected
class visible. The teacher should not have to guess which class they are
editing.

If no class is selected, show a prompt to select one before displaying
class-specific data. Changing the selected class must refresh all
class-dependent content and must not silently move unsaved data to
another class.

## 4. Page inventory

  -----------------------------------------------------------------------
  ID                Page              Priority          Main purpose
  ----------------- ----------------- ----------------- -----------------
  PG-01             Login             P1                Authenticate the
                                                        teacher

  PG-02             Dashboard         P1/P2             Provide an
                                                        overview and
                                                        shortcuts

  PG-03             My Classes        P1                List and select
                                                        classes

  PG-04             Class Details     P1                Show one class
                                                        and its academic
                                                        context

  PG-05             Students          P1                Search and manage
                                                        class students

  PG-06             Student Profile   P1                Review one
                                                        student's
                                                        information and
                                                        results

  PG-07             Subjects          P1                Manage subjects
                                                        and class
                                                        associations

  PG-08             Assessments       P1                Create and manage
                                                        assessments

  PG-09             Marks Entry       P1                Enter, validate,
                                                        and save marks

  PG-10             Excel Import      P1                Upload and
                                                        inspect a
                                                        workbook

  PG-11             Import Validation P1                Review errors and
                                                        confirm import

  PG-12             Results & Export  P1                Review results
                                                        and generate
                                                        export files

  PG-13             Statistics        P2                Analyze class and
                                                        assessment
                                                        performance

  PG-14             AI Performance    P3                Ask questions
                    Assistant                           about calculated
                                                        statistics

  PG-15             Settings          P1 support        Manage account
                                                        and application
                                                        configuration
  -----------------------------------------------------------------------

The inventory is a logical page list. Some pages may share a route
layout or be implemented as tabs, but their responsibilities and
behaviors should remain distinct.

------------------------------------------------------------------------

# 5. Detailed page specifications

## PG-01 --- Login

**Priority:** P1\
**Route suggestion:** `/login`\
**Purpose:** Allow an authorized teacher to access their workspace.

### Main content

-   Application logo and name.
-   Short description of the system.
-   Username or email field.
-   Password field.
-   Show/hide password control.
-   Login button.
-   Forgot-password link, only if password recovery is supported.

### User actions

1.  Enter account credentials.
2.  Submit the login form.
3.  View an understandable error if authentication fails.
4.  On success, enter the Dashboard.

### Validation and behavior

-   Both credential fields are required.
-   Trim accidental whitespace from the username/email where
    appropriate.
-   Do not expose whether a password or account lookup specifically
    failed if that would reveal account information.
-   Prevent repeated submissions while a request is pending.
-   Never store plain-text passwords in the database or browser storage.
-   Authentication must be performed by the backend.
-   Protect authenticated routes from unauthenticated access.

### Success state

The teacher is redirected to `/dashboard` or to the page they originally
requested.

### Error and empty states

-   Invalid credentials.
-   Account unavailable or disabled, if account status exists.
-   Network or server error.
-   Expired session.

### Out of scope unless confirmed

-   Public teacher registration.
-   Multi-factor authentication.
-   Password recovery email workflow.

------------------------------------------------------------------------

## PG-02 --- Dashboard

**Priority:** P1 for navigation and shortcuts; P2 for analytical
summaries\
**Route suggestion:** `/dashboard`\
**Purpose:** Give the teacher a quick overview of their work and direct
access to common tasks.

### Main content

#### A. Summary cards

Possible cards: - Number of classes. - Number of students. - Number of
subjects. - Number of assessments. - Number of assessments with marks
still incomplete.

Cards must display real values retrieved from the backend. If a value
cannot be calculated, show an appropriate unavailable state rather than
a fabricated number.

#### B. Class overview

-   List of the teacher's classes.
-   Student count per class.
-   A shortcut to open each class.
-   Optional class average, only when the grading data is sufficiently
    complete and the calculation rules are defined.

#### C. Recent activity

Examples: - Student import completed. - Student information updated. -
Assessment created. - Marks saved. - Results exported.

Activity history is optional if it is not part of the agreed backend
scope.

#### D. Quick actions

-   Import students.
-   Open a class.
-   Enter marks.
-   View results.

#### E. Alerts and reminders

Examples: - An assessment has missing marks. - An import is waiting for
confirmation. - Some student records need attention.

### User actions

-   Open a class.
-   Start an Excel import.
-   Navigate to Marks Entry.
-   Open Results & Export.
-   Open Statistics.

### Rules

-   Dashboard summaries must respect the teacher's access permissions.
-   Class averages must indicate whether they are provisional or based
    on complete marks.
-   Do not label a class average as final if required assessments or
    marks are missing.

### Empty state

If the teacher has no classes, explain how to create or configure a
class, or how to select an existing class if class creation is managed
elsewhere.

------------------------------------------------------------------------

## PG-03 --- My Classes

**Priority:** P1\
**Route suggestion:** `/classes`\
**Purpose:** Display the classes available to the teacher and allow the
teacher to select one.

### Main content

-   Page title: My Classes.
-   Search field.
-   Academic-year filter.
-   Class cards or a table.
-   Class name/code.
-   Academic level or group, if available.
-   Academic year.
-   Number of students.
-   Number of subjects.
-   Optional completion status for marks.

### User actions

-   Search for a class.
-   Filter by academic year.
-   Open a class.
-   Select a class as the current working context.

### Class creation

Whether teachers can create classes must be confirmed by the project
requirements. If allowed, provide a Create Class action and a form
containing only the approved class fields. If classes are imported or
provisioned by another process, do not display a misleading create
button.

### Validation and behavior

-   Prevent duplicate class identifiers within the relevant academic
    year, according to the agreed data rules.
-   Do not mix students from different classes.
-   Make the academic year visible.
-   Preserve the selected class context when navigating between
    class-related pages.

### Empty state

"No classes are available for this academic year." Provide the next
valid action, such as changing the year filter or using the approved
class setup process.

------------------------------------------------------------------------

## PG-04 --- Class Details

**Priority:** P1\
**Route suggestion:** `/classes/:classId`\
**Purpose:** Provide a central overview of one selected class.

### Main content

-   Class name and identifier.
-   Academic year.
-   Academic level/group, if applicable.
-   Student count.
-   Subject list.
-   Assessment overview.
-   Marks completion overview.
-   Shortcuts to Students, Subjects, Assessments, Marks Entry,
    Statistics, and Results.

### Suggested tabs

1.  Overview.
2.  Students.
3.  Subjects.
4.  Assessments.
5.  Results.

Tabs may link to dedicated pages rather than embedding every feature on
one screen.

### User actions

-   Open the student list for this class.
-   View or manage its subjects.
-   Create or review assessments.
-   Enter marks.
-   View class results.
-   Open class statistics.

### Rules

-   All displayed information must belong to the selected class.
-   A user must not access a class by guessing its ID if they do not
    have permission.
-   Changing class membership must be reflected consistently in the
    student list and relevant academic views.

------------------------------------------------------------------------

## PG-05 --- Students

**Priority:** P1\
**Route suggestion:** `/classes/:classId/students` and optionally
`/students`\
**Purpose:** Search, view, and manage student records.

### Main content

A table with agreed fields, for example: - Student full name. -
Massar/student identifier, if required and authorized. - Class. -
Status. - Available actions.

Avoid displaying unnecessary personal information in the list. Sensitive
fields should appear only where there is a clear operational need.

### Search and filters

-   Search by student name or approved identifier.
-   Filter by class.
-   Filter by record status, if statuses exist.
-   Sort by name or another useful field.

### User actions

-   Open a student profile.
-   Add a student manually, if manual creation is permitted.
-   Edit student information.
-   Remove or archive a student, according to the agreed retention
    rules.
-   Navigate to Excel Import.

### Add/edit student form

Fields must follow the approved student data model. Possible fields
include: - Full name. - Student identifier. - Class. - Other required
school information.

Do not collect date of birth, address, parent contact details, or
identity-document information unless the SRS and stakeholders establish
that they are necessary.

### Validation and behavior

-   Enforce required fields.
-   Validate identifier format if a format is officially specified.
-   Detect duplicate identifiers within the relevant scope.
-   Explain validation errors beside the affected fields.
-   Confirm before destructive actions.
-   Preserve academic history when a student is archived or removed,
    according to the data-retention policy.

### Empty state

Show that the class has no students and provide the permitted next step:
import students or add one manually.

------------------------------------------------------------------------

## PG-06 --- Student Profile

**Priority:** P1\
**Route suggestion:** `/students/:studentId`\
**Purpose:** Show a student's school information and academic
performance in one place.

### Main content

#### A. Student information

-   Full name.
-   Student identifier, if applicable.
-   Current class.
-   Other approved school information.

#### B. Academic overview

-   Current subject results.
-   Assessment marks.
-   Calculated averages.
-   Missing marks or incomplete results.
-   Academic period, if applicable.

#### C. Performance history

If historical data is available: - Previous assessment results. -
Changes in performance over time. - Comparisons across academic periods,
where valid.

### User actions

-   Edit student information.
-   Open the student's marks.
-   View detailed results.
-   Return to the class student list.

### Rules

-   Clearly distinguish entered marks from calculated averages.
-   Indicate missing data.
-   Do not compare results from incompatible grading scales or academic
    periods.
-   Restrict access to authorized teacher accounts.
-   Avoid exposing one student's personal or academic information in
    another student's profile.

------------------------------------------------------------------------

## PG-07 --- Subjects

**Priority:** P1\
**Route suggestion:** `/classes/:classId/subjects`\
**Purpose:** Manage subjects associated with a class.

### Main content

A list or table showing: - Subject name. - Subject code, if used. -
Coefficient, if part of the approved grading policy. - Class
association. - Number of assessments. - Available actions.

### User actions

-   Add a subject to a class.
-   Edit subject details.
-   Remove a subject association.
-   Open assessments for a subject.

### Add/edit form

Possible fields: - Subject name. - Subject code. - Coefficient. -
Academic level or class association.

### Validation and behavior

-   Subject name is required.
-   Coefficient must be a valid positive value if coefficients are used.
-   Prevent duplicate subject associations within the same class, unless
    the academic model explicitly allows them.
-   Before removing a subject with marks or assessments, explain the
    consequences and require confirmation.
-   Do not silently delete historical academic records.

### Important decision

Confirm whether a subject is a reusable global entity assigned to
multiple classes, or a class-specific record. The database and UI should
follow one consistent model.

------------------------------------------------------------------------

## PG-08 --- Assessments

**Priority:** P1\
**Route suggestion:** `/classes/:classId/assessments`\
**Purpose:** Create and manage the assessments used to evaluate
students.

### Main content

Assessment list with: - Assessment name. - Class. - Subject. -
Assessment type. - Date or academic period, if required. - Maximum
mark. - Marks completion status. - Available actions.

### Create/edit assessment form

Fields: - Assessment title. - Class. - Subject. - Assessment
category/type. - Maximum possible mark. - Assessment date or period, if
required by the SRS. - Other grading-policy fields approved by
stakeholders.

### User actions

-   Create an assessment.
-   Edit assessment details.
-   Open Marks Entry.
-   View completion status.
-   Delete or archive an assessment, subject to data rules.

### Validation and behavior

-   Required fields must be completed.
-   Maximum mark must be greater than zero.
-   The selected subject must belong to the selected class.
-   Assessment type must be one of the configured allowed types.
-   Do not allow a maximum-mark change to silently invalidate existing
    marks. If a change is permitted, revalidate affected marks and
    explain the impact.
-   Missing marks must be represented distinctly from a mark of zero.

### Empty state

Explain that the teacher must create or select a subject before creating
an assessment.

------------------------------------------------------------------------

## PG-09 --- Marks Entry

**Priority:** P1\
**Route suggestion:** `/classes/:classId/marks`\
**Purpose:** Allow the teacher to enter and update marks for one
assessment.

### Selection controls

At the top of the page: - Class selector. - Subject selector. -
Assessment selector. - Academic period, if relevant.

The current selection must be clearly visible.

### Main content

A gradebook-style table: - Student name. - Student identifier, if
needed. - Mark input. - Maximum mark. - Validation status. - Save
status.

### User actions

-   Enter a mark.
-   Edit an existing mark.
-   Move between students or fields using the keyboard.
-   Save changes.
-   Cancel unsaved changes.
-   View calculation details where appropriate.

### Validation rules

-   Mark must be numeric.
-   Mark must not be below the allowed minimum.
-   Mark must not exceed the assessment maximum.
-   Decimal precision must follow the approved grading policy.
-   Empty mark means "not entered"; it must not be automatically treated
    as zero.
-   Invalid entries must be highlighted and must not be saved.
-   The backend must repeat validation; frontend validation alone is
    insufficient.

### Save behavior

-   Provide a clear Save action.
-   Show which records were saved and which failed.
-   Avoid losing valid entries if one row contains an error.
-   Warn before navigating away with unsaved changes.
-   Protect against accidental duplicate submissions.

### Automatic grading

After valid marks are saved, the backend grading service calculates the
relevant results using the approved formulas and configuration.

The UI should: - Display calculated results. - Identify incomplete
calculations. - Avoid presenting provisional results as final. - Never
implement a separate, conflicting grading formula only in the frontend.

### Important rule

The grading service is the authoritative source for official
calculations. The AI assistant must not calculate or overwrite official
marks.

------------------------------------------------------------------------

## PG-10 --- Excel Import

**Priority:** P1\
**Route suggestion:** `/import`\
**Purpose:** Start the student import workflow using an Excel workbook.

### Main content

-   Short explanation of supported import files.
-   Downloadable template, if the project defines one.
-   File selection or drag-and-drop area.
-   Supported file type and size information.
-   Selected file name and size.
-   Continue/Analyze button.

### Supported file

The initial implementation should define the exact supported workbook
format, such as `.xlsx`. Legacy `.xls` support should not be promised
unless implemented and tested.

### User actions

1.  Select an Excel file.
2.  Upload it for analysis.
3.  Wait for processing.
4.  Continue to the validation preview.

### Validation before analysis

-   File is present.
-   File extension and actual workbook format are supported.
-   File is not empty or corrupted.
-   File size is within the configured limit.
-   Required worksheet or columns can be identified.

### Processing behavior

The backend uses the Excel-processing service to read the workbook. It
should not save student records permanently at this stage.

The service should identify: - Recognized columns. - Missing required
columns. - Empty rows. - Invalid values. - Duplicate records within the
file. - Potential conflicts with existing records.

### Error states

-   Unsupported file format.
-   Corrupted workbook.
-   Missing worksheet or required columns.
-   File too large.
-   Processing failure.

### Privacy and security

-   Validate uploaded files on the server.
-   Do not trust the file extension alone.
-   Apply file-size limits.
-   Store temporary files safely and remove them according to a defined
    cleanup policy.
-   Do not expose uploaded workbook contents to unauthorized users.

------------------------------------------------------------------------

## PG-11 --- Import Validation

**Priority:** P1\
**Route suggestion:** `/import/:importId/validation`\
**Purpose:** Let the teacher inspect the import result and explicitly
confirm which records should be saved.

### Main content

#### A. Import summary

Display counts for: - Total rows detected. - Valid records. - Invalid
records. - Duplicate records. - Records that may already exist in the
database.

Counts must be calculated from the actual import result.

#### B. Preview table

Show the relevant imported fields and a validation status for each
row: - Valid. - Warning. - Invalid. - Duplicate or conflict.

#### C. Error details

For each invalid row, show: - Row number in the workbook. - Field with
the problem. - Explanation of the problem. - Suggested correction, when
possible.

#### D. Duplicate handling

Explain whether a record: - Duplicates another row in the uploaded
file. - Matches an existing student. - Has a conflicting identifier or
class assignment.

Do not silently overwrite existing student records.

### User actions

-   Review the preview.
-   Correct source data and upload again, or use an explicitly supported
    correction feature.
-   Exclude invalid rows if partial imports are allowed.
-   Confirm import.
-   Cancel import.

### Confirmation behavior

Before saving, show a clear summary of exactly which records will be
imported and which will be skipped.

The teacher must explicitly confirm the operation.

### Data integrity rules

-   No permanent student records should be created before confirmation.
-   Revalidate data on the backend at confirmation time.
-   Use a transaction or equivalent safe persistence strategy so a
    failed import does not leave inconsistent partial data.
-   Make repeated confirmation requests safe against accidental
    duplicate imports.
-   Record an import outcome for troubleshooting if import history is
    included in scope.

### Key product decision

Decide whether the system supports: 1. All-or-nothing import, where
every record must be valid; or 2. Partial import, where valid records
can be saved while invalid records are excluded.

The interface must explain the selected policy before confirmation.

------------------------------------------------------------------------

## PG-12 --- Results & Export

**Priority:** P1\
**Route suggestion:** `/classes/:classId/results`\
**Purpose:** Review calculated academic results and export them in the
required Massar-compatible format.

### Selection controls

-   Academic year.
-   Class.
-   Subject or all relevant subjects.
-   Academic period or term, if applicable.
-   Result status: provisional, complete, or finalized, if these
    statuses are defined.

### Main content

Results table with: - Student name. - Student identifier, if required. -
Subject marks or averages. - Overall result, where defined. -
Missing/incomplete status. - Calculation status.

### Result details

The teacher should be able to inspect: - Source marks used in the
calculation. - Relevant assessment values. - Coefficients or weights. -
Formula/configuration version, if historical reproducibility is
required.

### Export workflow

1.  Teacher selects the class and academic period.
2.  System checks whether the required results are available.
3.  System identifies missing or invalid data.
4.  Teacher reviews the export summary.
5.  Teacher confirms export.
6.  Backend generates the file in the agreed Massar-compatible
    structure.
7.  Teacher downloads the generated file.

### Export validation

-   Required identifiers and fields must be present.
-   Marks must respect the approved ranges and precision.
-   The export must use the exact agreed column names, order, worksheet
    names, formats, and coding conventions.
-   The system must not claim compatibility until it has been tested
    against an authorized target template or import process.
-   Show a clear error if required data is missing.

### Important distinction

"Massar-compatible" must be defined by a real specification or sample
workbook supplied by an authorized stakeholder. Do not guess the export
structure.

### Export history

Optional: - Export date. - Class and period. - File name. - Teacher who
generated it. - Export status.

Only include this if it fits the project scope and data-retention
policy.

------------------------------------------------------------------------

## PG-13 --- Statistics

**Priority:** P2\
**Route suggestion:** `/classes/:classId/statistics`\
**Purpose:** Present reliable, understandable summaries of class and
student performance.

### Filters

-   Academic year.
-   Class.
-   Subject.
-   Assessment.
-   Academic period.

### Main statistics

#### A. Class averages

-   Average mark for the selected class/subject/assessment.
-   Average by subject.
-   Average by assessment.
-   Comparison between periods, if comparable data exists.

#### B. Student performance

-   Individual student result overview.
-   Distribution of results across defined ranges.
-   Students with incomplete marks.
-   Students whose results have changed over time, when sufficient data
    exists.

#### C. Assessment comparisons

-   Compare class averages across assessments.
-   Identify assessments with unusually high or low class averages.
-   Compare subjects only when the grading scales and calculation
    methods are compatible.

### Suggested visualizations

-   Bar chart: average by subject.
-   Line chart: class average across assessments or periods.
-   Histogram/bar distribution: number of students in result ranges.
-   Table: student results and completion status.

### User actions

-   Change filters.
-   View the students behind an aggregate where authorized.
-   Open a student profile.
-   Navigate to Results & Export.
-   Open the AI Performance Assistant with the current context, if
    enabled.

### Rules

-   Statistics must come from backend-calculated values.
-   Show the number of records included in each calculation.
-   Explain when missing marks are excluded.
-   Distinguish provisional from finalized results.
-   Do not compare incompatible scales or periods.
-   Handle empty datasets without displaying misleading charts.
-   Use consistent rounding and labels.

### Privacy

Aggregate statistics should be preferred over unnecessary exposure of
individual student data. Access to individual records must follow the
same permissions as the Students and Student Profile pages.

------------------------------------------------------------------------

## PG-14 --- AI Performance Assistant

**Priority:** P3\
**Route suggestion:** `/ai-assistant`\
**Purpose:** Help the teacher understand trends in verified academic
statistics through natural-language questions and explanations.

### Main content

-   Assistant title and short explanation of its limits.
-   Current class/subject/period context.
-   Suggested question prompts.
-   Conversation area.
-   Text input.
-   Send button.
-   Clear conversation action, if conversation history is supported.

### Example questions

-   "What is the average performance in this class?"
-   "Which subjects have the lowest class averages?"
-   "How did the class average change between these assessments?"
-   "What trends can be observed in the current results?"
-   "Which areas may need more teaching attention?"

These are examples, not precomputed answers. The assistant must use the
selected context and actual available statistics.

### Expected response behavior

The assistant should: - Explain statistics in plain language. - Identify
trends supported by the supplied data. - State which class, subject,
period, and number of records it analyzed. - Mention missing data or
limitations. - Distinguish observations from suggestions. - Avoid making
unsupported claims about a student's ability or personal circumstances.

### Data flow and architecture

1.  The teacher selects a class or analytical context.
2.  The frontend sends the question and context to the FastAPI backend.
3.  The backend obtains authorized, calculated statistics from the
    application.
4.  The backend prepares a limited, structured context for the AI
    service.
5.  The AI service generates an explanation.
6.  The backend returns the response to the frontend.

The AI must not receive unrestricted database access.

### Strict functional boundaries

The assistant must not: - Calculate or modify official grades. - Insert,
update, or delete student records. - Execute arbitrary SQL generated by
a model. - Invent marks, statistics, or student information. - Present
guesses as verified facts. - Make consequential decisions about
students.

### Privacy and security

-   Do not send student names, Massar identifiers, birth dates, contact
    details, or other directly identifying data to an external AI
    service unless an approved legal and privacy basis explicitly
    permits it.
-   Prefer aggregated or anonymized statistics.
-   Enforce teacher authorization before retrieving data.
-   Keep API keys on the backend, never in the React application.
-   Do not log sensitive student information in prompts or application
    logs.
-   Explain when the AI service is unavailable.
-   The core application must continue to work without AI.

### AI availability

If the application must work offline, the AI feature should be clearly
marked as requiring an internet connection or configured AI service. It
must not block class management, Excel processing, grading, statistics,
or export.

### Acceptance expectations

-   The assistant's factual statements must be traceable to supplied
    statistics.
-   It must acknowledge insufficient data.
-   It must not alter stored records.
-   It must not replace deterministic grading logic.

------------------------------------------------------------------------

## PG-15 --- Settings

**Priority:** P1 support\
**Route suggestion:** `/settings`\
**Purpose:** Provide access to account and approved application
configuration.

### Sections

#### A. Teacher profile

-   Display name.
-   Email or username.
-   Other account fields supported by the authentication model.

#### B. Security

-   Change password.
-   Sign out.
-   Session information, if supported.

#### C. Academic configuration

Only include settings explicitly approved by the grading and academic
requirements: - Academic year. - Grading scale. - Decimal precision. -
Assessment types. - Formula parameters or coefficients, if configurable.

#### D. Application preferences

Optional: - Language. - Theme. - Table display preferences.

### Validation and behavior

-   Validate changes on the backend.
-   Require the current password when changing sensitive credentials,
    where appropriate.
-   Explain the effect of changing grading configuration.
-   Do not retroactively recalculate historical finalized results
    without an explicit, controlled process.
-   Record configuration changes when auditability is required.

------------------------------------------------------------------------

# 6. End-to-end workflows

## 6.1 First-time teacher workflow

``` text
Login
  |
  v
Dashboard
  |
  v
Select or configure academic year
  |
  v
My Classes
  |
  v
Open a class
  |
  v
Import students
  |
  v
Review import validation
  |
  v
Confirm import
  |
  v
Manage students and subjects
  |
  v
Create assessments
  |
  v
Enter marks
  |
  v
Review calculated results
  |
  v
View statistics
  |
  v
Optional: Ask AI assistant
  |
  v
Export Massar-compatible results
```

## 6.2 Regular marks-entry workflow

``` text
Dashboard
  -> My Classes
  -> Select class
  -> Assessments
  -> Select assessment
  -> Marks Entry
  -> Enter marks
  -> Validate
  -> Save
  -> Review calculated results
```

## 6.3 Excel import workflow

``` text
Excel Import
  -> Select workbook
  -> Upload for analysis
  -> Backend reads workbook
  -> Validate columns and rows
  -> Import Validation preview
  -> Teacher reviews errors and duplicates
  -> Teacher confirms
  -> Backend revalidates and saves
  -> Import result summary
```

## 6.4 Results export workflow

``` text
Results & Export
  -> Select class and period
  -> Load calculated results
  -> Check completeness
  -> Show export validation
  -> Teacher confirms
  -> Generate compatible workbook
  -> Download file
```

# 7. Global business rules reflected in the UI

The following rules must be consistent across all pages:

1.  **Backend authority:** The backend is authoritative for validation,
    persistence, permissions, and grading calculations.
2.  **No premature import:** Excel data is previewed and validated
    before permanent student records are created.
3.  **Explicit confirmation:** The teacher confirms an import or export
    before the final operation.
4.  **Missing is not zero:** An unentered mark must not be treated as a
    mark of zero unless the approved grading policy explicitly says so.
5.  **One grading implementation:** Official grading formulas must be
    implemented in one authoritative backend service and tested.
6.  **Visible calculation status:** Results must indicate whether they
    are incomplete, provisional, or final, if those states are part of
    the approved model.
7.  **No silent overwrites:** Existing student records and marks must
    not be overwritten without a clear, approved rule.
8.  **Class isolation:** Class-specific pages must only show data for
    the selected class and authorized teacher.
9.  **Data minimization:** Collect and display only student information
    required for the project.
10. **AI is advisory:** AI can explain trends but cannot calculate
    official grades or mutate academic records.
11. **Graceful AI failure:** AI downtime must not disable the core
    application.
12. **Export fidelity:** Export format must be verified against an
    authorized Massar-compatible template or specification.

# 8. Reusable UI components

The following components should be shared across pages to keep the
interface consistent:

  Component                Responsibility
  ------------------------ ------------------------------------------------------
  `AppLayout`              Authenticated page shell
  `Sidebar`                Main navigation
  `Topbar`                 Account menu, page context, notifications
  `Breadcrumbs`            Show navigation hierarchy
  `PageHeader`             Page title, description, primary action
  `ClassSelector`          Select current class
  `AcademicYearSelector`   Select academic year
  `SummaryCard`            Display a key metric
  `DataTable`              Reusable searchable/sortable table
  `SearchInput`            Search records
  `FilterBar`              Page filters
  `StatusBadge`            Show valid, warning, invalid, draft, or final status
  `ConfirmDialog`          Confirm destructive or final actions
  `FormField`              Consistent labels and validation messages
  `EmptyState`             Explain when no data exists
  `LoadingState`           Indicate pending requests
  `ErrorState`             Explain loading or processing failures
  `ToastMessage`           Display operation feedback
  `ChartCard`              Consistent chart container
  `FileDropzone`           Excel file selection
  `ImportPreviewTable`     Preview imported rows and validation
  `MarkInput`              Validated mark entry
  `ExportSummary`          Preview export readiness and outcome
  `ChatMessage`            Display AI conversation messages

These are conceptual component responsibilities. Final component
boundaries should be chosen after the wireframes and interactions are
agreed.

# 9. Proposed frontend route map

``` text
/login

/dashboard

/classes
/classes/:classId
/classes/:classId/students
/classes/:classId/subjects
/classes/:classId/assessments
/classes/:classId/marks
/classes/:classId/results
/classes/:classId/statistics

/students/:studentId

/import
/import/:importId/validation

/ai-assistant

/settings
```

Routes are suggestions. They may be adjusted to match the final
navigation and authorization model.

# 10. Non-functional UI requirements

## 10.1 Usability

-   The main teacher workflow should be understandable without technical
    knowledge.
-   Common actions should be easy to find.
-   Forms should use clear labels and helpful validation.
-   Important actions should not be hidden behind unnecessary
    navigation.
-   Use consistent terminology throughout the application.

## 10.2 Performance

-   Avoid loading every student and every mark at once for large
    classes.
-   Use pagination or server-side filtering when needed.
-   Show progress for Excel processing.
-   Avoid recalculating all results unnecessarily.
-   Load dashboard charts only when their data is needed.

## 10.3 Accessibility

-   Support keyboard navigation.
-   Associate form labels with their inputs.
-   Do not rely on color alone to communicate errors or status.
-   Provide accessible names for icon-only controls.
-   Use readable text sizes and sufficient contrast.

## 10.4 Responsive behavior

-   Desktop: persistent sidebar and full data tables.
-   Tablet: collapsible sidebar and adaptable tables.
-   Mobile: navigation drawer and simplified table presentation.
-   Core workflows should remain usable on smaller screens, although
    desktop may be the primary target for spreadsheet-heavy tasks.

## 10.5 Security and privacy

-   Enforce authentication and authorization on the backend.
-   Validate all input on the backend.
-   Protect sensitive routes and records.
-   Keep secrets and AI API keys out of frontend code and source
    control.
-   Avoid unnecessary personal data in logs, analytics, and AI requests.
-   Use secure session handling and appropriate password hashing.
-   Define backup, retention, and deletion policies for student records
    and uploaded files.

# 11. Acceptance checklist by priority

## P1 --- Core workflow

-   [ ] Teacher can authenticate and access their workspace.
-   [ ] Teacher can view and select an authorized class.
-   [ ] Class context remains clear when navigating.
-   [ ] Teacher can upload a supported Excel workbook.
-   [ ] The system validates workbook structure and student rows.
-   [ ] The system identifies invalid and duplicate records.
-   [ ] The teacher can inspect the import preview.
-   [ ] No records are permanently imported before confirmation.
-   [ ] Confirmed records are saved consistently.
-   [ ] Teacher can search and manage students.
-   [ ] Teacher can view a student profile.
-   [ ] Teacher can manage subjects according to the approved data
    model.
-   [ ] Teacher can create and manage assessments.
-   [ ] Teacher can enter and edit marks.
-   [ ] Invalid marks are rejected by the backend.
-   [ ] Missing marks are distinct from zero.
-   [ ] Official grades are calculated using the approved formulas.
-   [ ] Results show incomplete/provisional status where applicable.
-   [ ] Teacher can review results.
-   [ ] Teacher can generate and download a verified Massar-compatible
    export.

## P2 --- Statistics and dashboard

-   [ ] Dashboard shows real class and student summaries.
-   [ ] Teacher can view class averages.
-   [ ] Teacher can inspect student performance.
-   [ ] Teacher can compare assessments.
-   [ ] Charts reflect backend-calculated data.
-   [ ] Missing data and calculation limitations are visible.
-   [ ] Filters work consistently.

## P3 --- AI Performance Assistant

-   [ ] Teacher can submit a natural-language question.
-   [ ] Assistant receives only authorized and necessary context.
-   [ ] Responses explain actual calculated statistics.
-   [ ] Assistant acknowledges missing or insufficient data.
-   [ ] Assistant cannot modify marks or student records.
-   [ ] Assistant cannot execute arbitrary SQL.
-   [ ] The application remains usable if the AI service is unavailable.
-   [ ] Sensitive identifying student data is not sent externally
    without explicit approval.

# 12. Decisions that must be confirmed before implementation

The page design depends on several rules that should not be guessed.

  -----------------------------------------------------------------------
  Decision                Why it matters          Required confirmation
  ----------------------- ----------------------- -----------------------
  Exact Massar import     Determines workbook     Authorized sample
  template                parsing and column      workbook or
                          mapping                 specification

  Exact Massar export     Determines whether the  Authorized export
  format                  generated file is       template or
                          genuinely compatible    specification

  Class setup process     Determines whether      Stakeholder decision
                          teachers create classes 
                          or select preconfigured 
                          classes                 

  Student fields          Determines form fields  Approved student data
                          and privacy scope       model

  Duplicate policy        Prevents accidental     Rules for matching
                          record replacement      existing students

  Partial vs              Determines import       Stakeholder decision
  all-or-nothing import   confirmation behavior   

  Grading formulas        Official results depend Confirmed formula
                          on exact formulas       specification and
                                                  examples

  Missing marks policy    Missing marks must not  Academic policy
                          be confused with zero   

  Assessment types and    Affect assessment setup Approved academic
  coefficients            and grading             configuration

  Finalization and        Protects historical     Rules for editing
  recalculation           results                 finalized results

  Teacher roles and       Determines access       Confirmed user/role
  permissions             control                 model

  Runtime AI permission   AI use during           Explicit organizer
                          development and AI use  approval
                          inside the product are  
                          separate questions      

  Offline requirement     External AI services    Confirm what must work
                          require internet        offline

  Data retention and      Student records are     Approved handling and
  privacy                 sensitive               retention rules
  -----------------------------------------------------------------------

# 13. Recommended implementation order

The application should be implemented in small, testable increments.

### Phase 1 --- Application foundation

-   Login and protected application layout.
-   Sidebar and routing.
-   Teacher and class context.
-   Database connection and core data models.

### Phase 2 --- Class and student management

-   My Classes.
-   Class Details.
-   Students list.
-   Student Profile.
-   Subjects.

### Phase 3 --- Excel import

-   Workbook upload.
-   Workbook parsing.
-   Validation and duplicate detection.
-   Preview and teacher confirmation.
-   Safe persistence and import result.

### Phase 4 --- Assessments and grading

-   Assessment management.
-   Marks Entry.
-   Backend validation.
-   Grading service.
-   Unit tests for every approved grading rule and edge case.

### Phase 5 --- Results and export

-   Results page.
-   Completeness checks.
-   Massar-compatible export.
-   Verification against the authorized target format.

### Phase 6 --- Dashboard and statistics

-   Dashboard summaries.
-   Class averages.
-   Student performance.
-   Assessment comparisons.
-   Charts and filters.

### Phase 7 --- AI assistant

-   Confirm runtime AI permission.
-   Define safe, minimal statistics context.
-   Integrate the backend AI service.
-   Test grounded answers, insufficient-data behavior, privacy, and
    service failure.

------------------------------------------------------------------------

## 14. Final design principle

The application should be designed around the teacher's real workflow,
not around the technology stack.

The most important path is:

**Select class → Import students → Validate and confirm → Manage
academic information → Create assessments → Enter marks → Calculate
results → Export results.**

The Dashboard, Statistics, and AI Assistant should make this workflow
easier to understand and operate. They must never compromise the
accuracy, privacy, or reliability of the core student-management
functions.
