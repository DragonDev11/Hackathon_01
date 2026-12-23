import io
from datetime import date, datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_subject
from app.db.session import get_db
from app.models import (
    ActivityScore,
    Assessment,
    Classroom,
    Mark,
    Semester,
    Student,
    Subject,
)
from app.schemas import (
    ActivityWrite,
    AssessmentCreate,
    ClassCreate,
    ClassSubjectWrite,
    ImportConfirmation,
    MarkWrite,
    SemesterCreate,
    StudentCreate,
    StudentUpdate,
    SubjectCreate,
)
from app.services.grading import exam_total, normalize_activity, round2, semester_gpa

router = APIRouter(prefix="/resources", tags=["workspace"])


def dto_student(x):
    return {
        "id": x.id,
        "class_id": x.class_id,
        "first_name": x.first_name,
        "last_name": x.last_name,
        "full_name": f"{x.first_name} {x.last_name}".strip(),
        "massar_code": x.massar_code,
        "gender": x.gender,
        "birth_date": x.birth_date.isoformat() if x.birth_date else None,
        "birth_place": x.birth_place,
        "status": x.status,
    }


def valid_mark(x):
    if any(v is not None and (v < 0 or v > 20) for v in (x.official, x.integrated)):
        raise HTTPException(422, "Marks must be between 0 and 20.")


@router.get("/overview")
def overview(db: Session = Depends(get_db), _: str = Depends(get_current_subject)):
    return {
        "classes": db.query(Classroom).count(),
        "students": db.query(Student).filter_by(status="active").count(),
        "subjects": db.query(Subject).count(),
        "assessments": db.query(Assessment).count(),
    }


@router.get("/classes")
def classes(db: Session = Depends(get_db), _: str = Depends(get_current_subject)):
    return [
        {
            "id": c.id,
            "name": c.name,
            "level": c.level,
            "academic_year": c.academic_year,
            "student_count": db.query(Student)
            .filter_by(class_id=c.id, status="active")
            .count(),
        }
        for c in db.query(Classroom).order_by(Classroom.name)
    ]


@router.post("/classes")
def create_class(
    data: ClassCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    if (
        db.query(Classroom)
        .filter_by(name=data.name, academic_year=data.academic_year)
        .first()
    ):
        raise HTTPException(
            409, "A class with this name already exists for the academic year."
        )
    x = Classroom(**data.model_dump())
    db.add(x)
    db.flush()
    for position in (1, 2):
        sem = Semester(class_id=x.id, name=f"Semestre {position}", position=position)
        db.add(sem)
        db.flush()
        db.add(Assessment(semester_id=sem.id, name="Examen 1", kind="exam", position=1))
    db.commit()
    db.refresh(x)
    return {
        "id": x.id,
        "name": x.name,
        "level": x.level,
        "academic_year": x.academic_year,
        "student_count": 0,
    }


@router.delete("/classes/{class_id}")
def delete_class(
    class_id: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    x = db.get(Classroom, class_id)
    if not x:
        raise HTTPException(404, "Class not found")
    db.delete(x)
    db.commit()
    return {"ok": True}


@router.get("/students")
def students(
    class_id: int | None = None,
    q: str = "",
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    query = db.query(Student)
    if class_id:
        query = query.filter_by(class_id=class_id)
    if q:
        query = query.filter(
            (Student.first_name.ilike(f"%{q}%"))
            | (Student.last_name.ilike(f"%{q}%"))
            | (Student.massar_code.ilike(f"%{q}%"))
        )
    return [
        dto_student(x) for x in query.order_by(Student.last_name, Student.first_name)
    ]


@router.get("/students/{sid}")
def student_profile(
    sid: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    student = db.get(Student, sid)
    if not student:
        raise HTTPException(404, "Student not found")
    classroom = db.get(Classroom, student.class_id)
    records = []
    contexts = classroom.subjects if classroom and classroom.subjects else [None]
    for sem in (
        db.query(Semester)
        .filter_by(class_id=student.class_id)
        .order_by(Semester.position)
    ):
        for subject in contexts:
            result = _results_payload(
                student.class_id, sem.id, subject.id if subject else None, db, True
            )
            row = next(
                (x for x in result["students"] if x["student"]["id"] == sid), None
            )
            if row:
                records.append(
                    {
                        "semester": sem.name,
                        "subject": subject.name if subject else None,
                        "gpa": row["gpa"],
                        "iat": row["iat"],
                        "pending": row["pending"],
                        "assessments": row["assessments"],
                    }
                )
    return {
        "student": dto_student(student),
        "class_name": classroom.name if classroom else "",
        "academic_year": classroom.academic_year if classroom else "",
        "results": records,
    }


@router.post("/students")
def create_student(
    data: StudentCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    if not db.get(Classroom, data.class_id):
        raise HTTPException(404, "Select an existing class")
    values = data.model_dump()
    values["massar_code"] = values["massar_code"] or None
    if (
        values["massar_code"]
        and db.query(Student)
        .filter_by(class_id=values["class_id"], massar_code=values["massar_code"])
        .first()
    ):
        raise HTTPException(
            409, "That Massar code is already registered in this class."
        )
    x = Student(**values)
    db.add(x)
    db.commit()
    db.refresh(x)
    return dto_student(x)


@router.patch("/students/{sid}")
def update_student(
    sid: int,
    data: StudentUpdate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    x = db.get(Student, sid)
    if not x:
        raise HTTPException(404, "Student not found")
    changes = data.model_dump(exclude_unset=True)
    if "massar_code" in changes:
        changes["massar_code"] = changes["massar_code"] or None
    code = changes.get("massar_code", x.massar_code)
    if (
        code
        and db.query(Student)
        .filter(
            Student.class_id == x.class_id,
            Student.massar_code == code,
            Student.id != sid,
        )
        .first()
    ):
        raise HTTPException(
            409, "That Massar code is already registered in this class."
        )
    for key, value in changes.items():
        setattr(x, key, value)
    db.commit()
    return dto_student(x)


@router.delete("/students/{sid}")
def delete_student(
    sid: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    x = db.get(Student, sid)
    if not x:
        raise HTTPException(404, "Student not found")
    db.delete(x)
    db.commit()
    return {"ok": True}


@router.get("/subjects")
def subjects(db: Session = Depends(get_db), _: str = Depends(get_current_subject)):
    return [
        {"id": x.id, "name": x.name, "code": x.code}
        for x in db.query(Subject).order_by(Subject.name)
    ]


@router.get("/class-subjects")
def class_subject_list(
    class_id: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    classroom = db.get(Classroom, class_id)
    if not classroom:
        raise HTTPException(404, "Class not found.")
    return [
        {"id": x.id, "name": x.name, "code": x.code}
        for x in sorted(classroom.subjects, key=lambda s: s.name.lower())
    ]


@router.put("/class-subjects")
def assign_subject(
    data: ClassSubjectWrite,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    classroom = db.get(Classroom, data.class_id)
    subject = db.get(Subject, data.subject_id)
    if not classroom or not subject:
        raise HTTPException(404, "Class or subject not found.")
    if subject not in classroom.subjects:
        classroom.subjects.append(subject)
        db.flush()
        for semester in (
            db.query(Semester)
            .filter_by(class_id=classroom.id)
            .order_by(Semester.position)
        ):
            unassigned = (
                db.query(Assessment)
                .filter_by(semester_id=semester.id, subject_id=None)
                .order_by(Assessment.position)
                .first()
            )
            if unassigned:
                unassigned.subject_id = subject.id
            else:
                db.add(
                    Assessment(
                        semester_id=semester.id,
                        subject_id=subject.id,
                        name="Examen 1",
                        kind="exam",
                        position=1,
                    )
                )
        db.commit()
    return {"ok": True, "class_id": classroom.id, "subject_id": subject.id}


@router.post("/subjects")
def create_subject(
    data: SubjectCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    if db.query(Subject).filter_by(name=data.name.strip()).first():
        raise HTTPException(409, "That subject already exists.")
    x = Subject(name=data.name.strip(), code=data.code.strip())
    db.add(x)
    db.commit()
    db.refresh(x)
    return {"id": x.id, "name": x.name, "code": x.code}


@router.get("/semesters")
def semesters(
    class_id: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    return [
        {"id": x.id, "class_id": x.class_id, "name": x.name, "position": x.position}
        for x in db.query(Semester)
        .filter_by(class_id=class_id)
        .order_by(Semester.position)
    ]


@router.post("/semesters")
def create_semester(
    data: SemesterCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    classroom = db.get(Classroom, data.class_id)
    if not classroom:
        raise HTTPException(404, "Class not found.")
    x = Semester(**data.model_dump())
    db.add(x)
    db.flush()
    if classroom.subjects:
        for subject in classroom.subjects:
            db.add(
                Assessment(
                    semester_id=x.id,
                    subject_id=subject.id,
                    name="Examen 1",
                    kind="exam",
                    position=1,
                )
            )
    else:
        db.add(Assessment(semester_id=x.id, name="Examen 1", kind="exam", position=1))
    db.commit()
    db.refresh(x)
    return {"id": x.id, "class_id": x.class_id, "name": x.name, "position": x.position}


@router.delete("/semesters/{sid}")
def delete_semester(
    sid: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    sem = db.get(Semester, sid)
    if not sem:
        raise HTTPException(404, "Semester not found")
    if db.query(Semester).filter_by(class_id=sem.class_id).count() <= 2:
        raise HTTPException(400, "A class must keep at least two semesters.")
    db.delete(sem)
    db.commit()
    return {"ok": True}


@router.get("/assessments")
def assessments(
    semester_id: int | None = None,
    subject_id: int | None = None,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    q = db.query(Assessment)
    if semester_id:
        q = q.filter_by(semester_id=semester_id)
    if subject_id:
        q = q.filter_by(subject_id=subject_id)
    return [
        {
            "id": x.id,
            "semester_id": x.semester_id,
            "subject_id": x.subject_id,
            "name": x.name,
            "kind": x.kind,
            "position": x.position,
        }
        for x in q.order_by(Assessment.position, Assessment.id)
    ]


@router.post("/assessments")
def create_assessment(
    data: AssessmentCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    sem = db.get(Semester, data.semester_id)
    if not sem:
        raise HTTPException(404, "Semester not found.")
    if (
        data.subject_id
        and not db.query(Classroom)
        .join(Classroom.subjects)
        .filter(Classroom.id == sem.class_id, Subject.id == data.subject_id)
        .first()
    ):
        raise HTTPException(422, "Subject is not assigned to this class.")
    x = Assessment(**data.model_dump())
    db.add(x)
    db.commit()
    db.refresh(x)
    return {
        "id": x.id,
        "semester_id": x.semester_id,
        "name": x.name,
        "kind": x.kind,
        "position": x.position,
    }


@router.delete("/assessments/{aid}")
def delete_assessment(
    aid: int, db: Session = Depends(get_db), _: str = Depends(get_current_subject)
):
    x = db.get(Assessment, aid)
    if not x:
        raise HTTPException(404, "Assessment not found")
    if (
        db.query(Assessment)
        .filter_by(semester_id=x.semester_id, subject_id=x.subject_id)
        .count()
        <= 1
    ):
        raise HTTPException(
            400, "Keep at least one assessment for each class subject and semester."
        )
    db.delete(x)
    db.commit()
    return {"ok": True}


@router.get("/marks")
def marks(
    semester_id: int,
    subject_id: int | None = None,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    query = db.query(Assessment).filter_by(semester_id=semester_id)
    if subject_id:
        query = query.filter_by(subject_id=subject_id)
    aids = [x.id for x in query]
    return [
        {
            "student_id": m.student_id,
            "assessment_id": m.assessment_id,
            "official": m.official,
            "integrated": m.integrated,
        }
        for m in db.query(Mark).filter(Mark.assessment_id.in_(aids))
    ]


@router.put("/marks")
def save_mark(
    data: MarkWrite,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    valid_mark(data)
    student = db.get(Student, data.student_id)
    assessment = db.get(Assessment, data.assessment_id)
    if not student or not assessment:
        raise HTTPException(404, "Student or assessment not found.")
    semester = db.get(Semester, assessment.semester_id)
    if not semester or semester.class_id != student.class_id:
        raise HTTPException(
            422, "The assessment and student must belong to the same class."
        )
    x = (
        db.query(Mark)
        .filter_by(student_id=data.student_id, assessment_id=data.assessment_id)
        .first()
    )
    if not x:
        x = Mark(student_id=data.student_id, assessment_id=data.assessment_id)
        db.add(x)
    x.official = data.official
    x.integrated = data.integrated
    db.commit()
    return {"ok": True}


@router.delete("/marks/{student_id}/{assessment_id}")
def delete_mark(
    student_id: int,
    assessment_id: int,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    student = db.get(Student, student_id)
    assessment = db.get(Assessment, assessment_id)
    if not student or not assessment:
        raise HTTPException(404, "Student or assessment not found.")
    semester = db.get(Semester, assessment.semester_id)
    if not semester or semester.class_id != student.class_id:
        raise HTTPException(
            422, "The assessment and student must belong to the same class."
        )
    mark = (
        db.query(Mark)
        .filter_by(student_id=student_id, assessment_id=assessment_id)
        .first()
    )
    if mark:
        db.delete(mark)
        db.commit()
    return {"ok": True}


@router.put("/activity-scores")
def save_activity(
    data: ActivityWrite,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    student = db.get(Student, data.student_id)
    semester = db.get(Semester, data.semester_id)
    if not student or not semester:
        raise HTTPException(404, "Student or semester not found.")
    if student.class_id != semester.class_id:
        raise HTTPException(
            422, "The student and semester must belong to the same class."
        )
    x = (
        db.query(ActivityScore)
        .filter_by(student_id=data.student_id, semester_id=data.semester_id)
        .first()
    )
    if not x:
        x = ActivityScore(student_id=data.student_id, semester_id=data.semester_id)
        db.add(x)
    for k, v in data.model_dump().items():
        if k not in ("student_id", "semester_id"):
            setattr(x, k, v)
    db.commit()
    return {"ok": True}


@router.get("/activity-scores")
def activity_scores(
    semester_id: int,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    sem = db.get(Semester, semester_id)
    if not sem:
        raise HTTPException(404, "Semester not found.")
    return [
        {
            "student_id": x.student_id,
            "semester_id": x.semester_id,
            "participation": x.participation,
            "behavior": x.behavior,
            "absence": x.absence,
            "notebook": x.notebook,
        }
        for x in db.query(ActivityScore).filter_by(semester_id=semester_id)
    ]


def _results_payload(
    class_id: int,
    semester_id: int,
    subject_id: int | None,
    db: Session,
    include_archived: bool = False,
):
    semester = db.get(Semester, semester_id)
    if not semester or semester.class_id != class_id:
        raise HTTPException(404, "Semester not found in this class.")
    if (
        subject_id
        and not db.query(Classroom)
        .join(Classroom.subjects)
        .filter(Classroom.id == class_id, Subject.id == subject_id)
        .first()
    ):
        raise HTTPException(404, "Subject is not assigned to this class.")
    roster_query = db.query(Student).filter_by(class_id=class_id)
    if not include_archived:
        roster_query = roster_query.filter_by(status="active")
    roster = roster_query.order_by(Student.last_name, Student.first_name).all()
    exam_query = db.query(Assessment).filter_by(semester_id=semester_id)
    if subject_id:
        exam_query = exam_query.filter_by(subject_id=subject_id)
    exams = exam_query.order_by(Assessment.position, Assessment.id).all()
    activity_rows = db.query(ActivityScore).filter_by(semester_id=semester_id).all()
    activities = {x.student_id: x for x in activity_rows}
    active_ids = {x.id for x in roster if x.status == "active"}
    class_activity_complete = bool(active_ids) and active_ids.issubset(
        activities.keys()
    )
    maxima = {
        key: max(
            (
                float(getattr(x, key))
                for x in activity_rows
                if x.student_id in active_ids
            ),
            default=0.0,
        )
        for key in ("participation", "behavior", "absence", "notebook")
    }
    markmap = (
        {
            (m.student_id, m.assessment_id): m
            for m in db.query(Mark)
            .filter(Mark.assessment_id.in_([e.id for e in exams]))
            .all()
        }
        if exams
        else {}
    )
    rows = []
    for student in roster:
        exam_rows = []
        totals = []
        for exam in exams:
            mark = markmap.get((student.id, exam.id))
            total = exam_total(mark.official, mark.integrated) if mark else None
            exam_rows.append(
                {"assessment_id": exam.id, "name": exam.name, "exam_total": total}
            )
            totals.append(total)
        activity = activities.get(student.id)
        parts = (
            normalize_activity(
                {
                    "participation": activity.participation,
                    "behavior": activity.behavior,
                    "absence": activity.absence,
                    "notebook": activity.notebook,
                },
                maxima,
            )
            if activity and class_activity_complete
            else None
        )
        iat = parts["total"] if parts else None
        gpa = semester_gpa(iat, totals)
        rows.append(
            {
                "student": dto_student(student),
                "assessments": exam_rows,
                "activity": parts,
                "iat": iat,
                "gpa": gpa,
                "pending": gpa is None,
            }
        )
    graded = sorted(
        (r for r in rows if r["gpa"] is not None),
        key=lambda r: (
            -r["gpa"],
            r["student"]["last_name"].lower(),
            r["student"]["first_name"].lower(),
        ),
    )
    for rank, row in enumerate(graded, 1):
        row["rank"] = rank
    return {
        "students": rows,
        "average": round2(sum(r["gpa"] for r in graded) / len(graded))
        if graded
        else None,
        "assessments": [{"id": e.id, "name": e.name} for e in exams],
    }


@router.get("/results")
def results(
    class_id: int,
    semester_id: int,
    subject_id: int | None = None,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    return _results_payload(class_id, semester_id, subject_id, db)


@router.post("/imports/preview")
async def import_preview(
    class_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    if not db.get(Classroom, class_id):
        raise HTTPException(404, "Class not found.")
    if not file.filename or not file.filename.lower().endswith((".xlsx", ".xlsm")):
        raise HTTPException(400, "Upload an .xlsx workbook.")
    content = await file.read(15 * 1024 * 1024 + 1)
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(413, "Workbook exceeds the 15 MB upload limit.")
    try:
        from openpyxl import load_workbook

        wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        ws = wb.active
        aliases = {
            "massar": ("massar", "student code", "code massar", "رمز"),
            "first": ("first name", "first_name", "prenom", "prénom", "الإسم", "الاسم"),
            "last": ("last name", "last_name", "surname", "nom", "النسب"),
            "full": (
                "full name",
                "student name",
                "nom complet",
                "اسم التلميذ",
                "الاسم الكامل",
            ),
            "birth_date": (
                "birth date",
                "date of birth",
                "تاريخ الإزدياد",
                "تاريخ الازدياد",
            ),
            "birth_place": ("birth place", "place of birth", "مكان الازدياد"),
            "gender": ("gender", "sex", "نوع", "النوع"),
        }
        found = None
        header_row = 0
        for row_number, row in enumerate(
            ws.iter_rows(min_row=1, max_row=min(ws.max_row or 1, 50), values_only=True),
            1,
        ):
            cells = [str(value or "").strip().lower() for value in row]
            indexes = {
                key: next(
                    (
                        i
                        for i, cell in enumerate(cells)
                        if any(term in cell for term in terms)
                    ),
                    None,
                )
                for key, terms in aliases.items()
            }
            if (
                indexes["massar"] is not None
                and (indexes["first"] is not None or indexes["full"] is not None)
                and (indexes["last"] is not None or indexes["full"] is not None)
            ):
                found = indexes
                header_row = row_number
                break
        if found is None:
            wb.close()
            raise HTTPException(
                422,
                "Could not identify Massar code and student name columns. Supported labels include Arabic Massar roster headers.",
            )
        seen = set()
        existing = {
            s.massar_code
            for s in db.query(Student).filter_by(class_id=class_id)
            if s.massar_code
        }
        rows = []
        for number, row in enumerate(
            ws.iter_rows(min_row=header_row + 1, values_only=True), header_row + 1
        ):
            if not any(value is not None for value in row):
                continue
            code = str(row[found["massar"]] or "").strip()
            if found["first"] is not None and found["last"] is not None:
                first_name = str(row[found["first"]] or "").strip()
                last_name = str(row[found["last"]] or "").strip()
            else:
                full_name = str(row[found["full"]] or "").strip()
                pieces = full_name.split(maxsplit=1)
                first_name = pieces[0] if pieces else ""
                last_name = pieces[1] if len(pieces) > 1 else ""
            raw_birth_date = (
                row[found["birth_date"]] if found["birth_date"] is not None else None
            )
            parsed_birth_date = None
            birth_date_invalid = False
            if raw_birth_date not in (None, ""):
                try:
                    parsed_birth_date = (
                        raw_birth_date.date()
                        if isinstance(raw_birth_date, datetime)
                        else raw_birth_date
                        if isinstance(raw_birth_date, date)
                        else date.fromisoformat(str(raw_birth_date).strip())
                    )
                except ValueError:
                    birth_date_invalid = True
            birth_place = (
                str(row[found["birth_place"]] or "").strip()
                if found["birth_place"] is not None
                else ""
            )
            gender = (
                str(row[found["gender"]] or "").strip()
                if found["gender"] is not None
                else ""
            )
            status = "valid"
            message = ""
            if not code or not first_name or not last_name:
                status = "invalid"
                message = "Massar code and first and last name are required."
            elif (
                len(code) > 40
                or len(first_name) > 100
                or len(last_name) > 100
                or len(birth_place) > 120
                or len(gender) > 20
            ):
                status = "invalid"
                message = "One or more fields exceed the supported length."
            elif birth_date_invalid:
                status = "invalid"
                message = "Birth date is not a supported date."
            elif code in seen:
                status = "duplicate"
                message = "Duplicate Massar code in this workbook."
            elif code in existing:
                status = "duplicate"
                message = "Student already exists in this class."
            seen.add(code)
            rows.append(
                {
                    "row": number,
                    "massar_code": code,
                    "first_name": first_name,
                    "last_name": last_name,
                    "birth_date": parsed_birth_date.isoformat()
                    if parsed_birth_date
                    else None,
                    "birth_place": birth_place or None,
                    "gender": gender,
                    "status": status,
                    "message": message,
                }
            )
            if len(rows) > 10000:
                wb.close()
                raise HTTPException(
                    413, "Workbook contains more than 10,000 student rows."
                )
        wb.close()
        return {
            "file_name": file.filename,
            "class_id": class_id,
            "rows": rows,
            "valid": sum(r["status"] == "valid" for r in rows),
            "invalid": sum(r["status"] == "invalid" for r in rows),
            "duplicates": sum(r["status"] == "duplicate" for r in rows),
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            422,
            "Could not read this workbook. Check that it is a valid, unencrypted Excel file.",
        ) from exc


@router.post("/imports/confirm")
def import_confirm(
    data: ImportConfirmation,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    if not db.get(Classroom, data.class_id):
        raise HTTPException(404, "Class not found.")
    codes = [row.massar_code for row in data.rows]
    if len(codes) != len(set(codes)):
        raise HTTPException(
            422, "Duplicate Massar codes must be resolved before confirmation."
        )
    existing = (
        {
            row[0]
            for row in db.query(Student.massar_code)
            .filter(Student.class_id == data.class_id, Student.massar_code.in_(codes))
            .all()
        }
        if codes
        else set()
    )
    if existing:
        raise HTTPException(
            409,
            "One or more students were added to this class after the preview. Please preview the workbook again.",
        )
    db.add_all(
        [
            Student(
                class_id=data.class_id,
                massar_code=row.massar_code,
                first_name=row.first_name,
                last_name=row.last_name,
                gender=row.gender,
                birth_date=row.birth_date,
                birth_place=row.birth_place,
            )
            for row in data.rows
        ]
    )
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            409, "Student data changed during import. Preview the workbook again."
        ) from exc
    return {"created": len(data.rows)}


@router.get("/export")
def export(
    class_id: int,
    semester_id: int,
    subject_id: int | None = None,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_subject),
):
    try:
        from openpyxl import Workbook
    except ImportError:
        raise HTTPException(503, "Excel export dependency is not installed.")
    data = _results_payload(class_id, semester_id, subject_id, db)
    problems = []
    for row in data["students"]:
        if row["pending"]:
            problems.append(
                f"{row['student']['full_name']}: missing activity or exam marks"
            )
        if not row["student"]["massar_code"]:
            problems.append(f"{row['student']['full_name']}: missing Massar code")
    if problems:
        raise HTTPException(
            422,
            {
                "message": "Export validation failed. Complete all results and Massar codes first.",
                "issues": problems,
            },
        )
    wb = Workbook()
    ws = wb.active
    ws.title = "Résultats"
    ws.append(
        [
            "Code Massar",
            "Nom",
            "Prénom",
            *[x["name"] for x in data["assessments"]],
            "IAT",
            "Moyenne semestre",
            "Rang",
        ]
    )
    for x in data["students"]:
        ws.append(
            [
                x["student"]["massar_code"],
                x["student"]["last_name"],
                x["student"]["first_name"],
                *[a["exam_total"] for a in x["assessments"]],
                x["iat"],
                x["gpa"],
                x.get("rank"),
            ]
        )
    out = io.BytesIO()
    wb.save(out)
    out.seek(0)
    return StreamingResponse(
        out,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="resultats-classe.xlsx"'},
    )
