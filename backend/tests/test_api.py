import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models  # noqa: F401
from app.db.base import Base
from app.db.session import get_db
from app.main import app


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    def override_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


def account(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Teacher",
            "email": "teacher@example.ma",
            "password": "StrongPass1!",
        },
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_auth_required_and_class_has_default_semesters_and_exams(client):
    assert client.get("/api/v1/resources/classes").status_code == 401
    headers = account(client)
    response = client.post(
        "/api/v1/resources/classes",
        headers=headers,
        json={"name": "1AC-1", "level": "1AC", "academic_year": "2026–2027"},
    )
    assert response.status_code == 200, response.text
    class_id = response.json()["id"]
    semesters = client.get(
        f"/api/v1/resources/semesters?class_id={class_id}", headers=headers
    ).json()
    assert len(semesters) == 2
    for semester in semesters:
        exams = client.get(
            f"/api/v1/resources/assessments?semester_id={semester['id']}",
            headers=headers,
        ).json()
        assert len(exams) == 1


def test_missing_activity_and_mark_data_remains_pending_and_cross_class_is_rejected(
    client,
):
    headers = account(client)
    c1 = client.post(
        "/api/v1/resources/classes", headers=headers, json={"name": "1AC-1"}
    ).json()
    c2 = client.post(
        "/api/v1/resources/classes", headers=headers, json={"name": "1AC-2"}
    ).json()
    s1 = client.post(
        "/api/v1/resources/students",
        headers=headers,
        json={
            "class_id": c1["id"],
            "first_name": "Aya",
            "last_name": "Benali",
            "massar_code": "G10000001",
        },
    ).json()
    sem1 = client.get(
        f"/api/v1/resources/semesters?class_id={c1['id']}", headers=headers
    ).json()[0]
    sem2 = client.get(
        f"/api/v1/resources/semesters?class_id={c2['id']}", headers=headers
    ).json()[0]
    exam1 = client.get(
        f"/api/v1/resources/assessments?semester_id={sem1['id']}", headers=headers
    ).json()[0]
    exam2 = client.get(
        f"/api/v1/resources/assessments?semester_id={sem2['id']}", headers=headers
    ).json()[0]
    bad = client.put(
        "/api/v1/resources/marks",
        headers=headers,
        json={
            "student_id": s1["id"],
            "assessment_id": exam2["id"],
            "official": 10,
            "integrated": 10,
        },
    )
    assert bad.status_code == 422
    pending = client.get(
        f"/api/v1/resources/results?class_id={c1['id']}&semester_id={sem1['id']}",
        headers=headers,
    ).json()
    assert pending["students"][0]["gpa"] is None
    assert pending["average"] is None
    assert (
        client.put(
            "/api/v1/resources/activity-scores",
            headers=headers,
            json={
                "student_id": s1["id"],
                "semester_id": sem1["id"],
                "participation": 0,
                "behavior": 0,
                "absence": 0,
                "notebook": 0,
            },
        ).status_code
        == 200
    )
    assert (
        client.put(
            "/api/v1/resources/marks",
            headers=headers,
            json={
                "student_id": s1["id"],
                "assessment_id": exam1["id"],
                "official": 12,
                "integrated": 14,
            },
        ).status_code
        == 200
    )
    complete = client.get(
        f"/api/v1/resources/results?class_id={c1['id']}&semester_id={sem1['id']}",
        headers=headers,
    ).json()
    # The second default semester assessment is irrelevant; this semester has one exam.
    assert complete["students"][0]["pending"] is False
    assert complete["students"][0]["assessments"][0]["exam_total"] == 13


def test_mark_range_is_enforced_by_schema(client):
    headers = account(client)
    c = client.post(
        "/api/v1/resources/classes", headers=headers, json={"name": "1AC-1"}
    ).json()
    s = client.post(
        "/api/v1/resources/students",
        headers=headers,
        json={"class_id": c["id"], "first_name": "Aya", "last_name": "Benali"},
    ).json()
    sem = client.get(
        f"/api/v1/resources/semesters?class_id={c['id']}", headers=headers
    ).json()[0]
    exam = client.get(
        f"/api/v1/resources/assessments?semester_id={sem['id']}", headers=headers
    ).json()[0]
    response = client.put(
        "/api/v1/resources/marks",
        headers=headers,
        json={
            "student_id": s["id"],
            "assessment_id": exam["id"],
            "official": 21,
            "integrated": 10,
        },
    )
    assert response.status_code == 422


def test_preview_reads_supplied_arabic_massar_roster_without_persisting(client):
    from pathlib import Path

    workbook = (
        Path(__file__).resolve().parents[2] / "Ressources" / "ListEleve_20240408.xlsx"
    )
    headers = account(client)
    classroom = client.post(
        "/api/v1/resources/classes", headers=headers, json={"name": "3ASCPMBA-1"}
    ).json()
    with workbook.open("rb") as source:
        response = client.post(
            f"/api/v1/resources/imports/preview?class_id={classroom['id']}",
            headers=headers,
            files={
                "file": (
                    workbook.name,
                    source,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            },
        )
    assert response.status_code == 200, response.text
    preview = response.json()
    assert preview["valid"] > 0
    assert preview["rows"][0]["massar_code"] == "E135096868"
    assert (
        client.get(
            f"/api/v1/resources/students?class_id={classroom['id']}", headers=headers
        ).json()
        == []
    )
    confirmed = client.post(
        "/api/v1/resources/imports/confirm",
        headers=headers,
        json={
            "class_id": classroom["id"],
            "rows": [row for row in preview["rows"] if row["status"] == "valid"],
        },
    )
    assert confirmed.status_code == 200, confirmed.text
    assert confirmed.json()["created"] == preview["valid"]
    assert (
        len(
            client.get(
                f"/api/v1/resources/students?class_id={classroom['id']}",
                headers=headers,
            ).json()
        )
        == preview["valid"]
    )


def test_subject_assignment_scopes_assessments_per_class_and_subject(client):
    headers = account(client)
    classroom = client.post(
        "/api/v1/resources/classes", headers=headers, json={"name": "1AC-1"}
    ).json()
    math = client.post(
        "/api/v1/resources/subjects", headers=headers, json={"name": "Mathematics"}
    ).json()
    science = client.post(
        "/api/v1/resources/subjects", headers=headers, json={"name": "Science"}
    ).json()
    assert (
        client.put(
            "/api/v1/resources/class-subjects",
            headers=headers,
            json={"class_id": classroom["id"], "subject_id": math["id"]},
        ).status_code
        == 200
    )
    semesters = client.get(
        f"/api/v1/resources/semesters?class_id={classroom['id']}", headers=headers
    ).json()
    math_assessments = client.get(
        f"/api/v1/resources/assessments?semester_id={semesters[0]['id']}&subject_id={math['id']}",
        headers=headers,
    ).json()
    assert (
        len(math_assessments) == 1 and math_assessments[0]["subject_id"] == math["id"]
    )
    assert (
        client.put(
            "/api/v1/resources/class-subjects",
            headers=headers,
            json={"class_id": classroom["id"], "subject_id": science["id"]},
        ).status_code
        == 200
    )
    science_assessments = client.get(
        f"/api/v1/resources/assessments?semester_id={semesters[0]['id']}&subject_id={science['id']}",
        headers=headers,
    ).json()
    assert (
        len(science_assessments) == 1
        and science_assessments[0]["id"] != math_assessments[0]["id"]
    )


def test_teacher_can_remove_a_grade_without_deleting_its_student(client):
    headers = account(client)
    classroom = client.post(
        "/api/v1/resources/classes", headers=headers, json={"name": "1AC-1"}
    ).json()
    student = client.post(
        "/api/v1/resources/students",
        headers=headers,
        json={"class_id": classroom["id"], "first_name": "Aya", "last_name": "Benali"},
    ).json()
    semester = client.get(
        f"/api/v1/resources/semesters?class_id={classroom['id']}", headers=headers
    ).json()[0]
    exam = client.get(
        f"/api/v1/resources/assessments?semester_id={semester['id']}", headers=headers
    ).json()[0]
    assert (
        client.put(
            "/api/v1/resources/marks",
            headers=headers,
            json={
                "student_id": student["id"],
                "assessment_id": exam["id"],
                "official": 14,
                "integrated": 15,
            },
        ).status_code
        == 200
    )
    assert (
        client.delete(
            f"/api/v1/resources/marks/{student['id']}/{exam['id']}", headers=headers
        ).status_code
        == 200
    )
    assert (
        client.get(
            f"/api/v1/resources/students?class_id={classroom['id']}", headers=headers
        ).json()[0]["id"]
        == student["id"]
    )
    result = client.get(
        f"/api/v1/resources/results?class_id={classroom['id']}&semester_id={semester['id']}",
        headers=headers,
    ).json()
    assert result["students"][0]["pending"] is True
