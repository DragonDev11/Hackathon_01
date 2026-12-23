"""Validated request and response contracts for the API."""

from datetime import date

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=256)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class Registration(Credentials):
    name: str = Field(min_length=1, max_length=120)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Name is required.")
        return value


class ClassCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    level: str = Field(default="", max_length=80)
    academic_year: str = Field(default="2026–2027", min_length=4, max_length=20)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        return value.strip()


class StudentCreate(BaseModel):
    class_id: int = Field(gt=0)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    massar_code: str | None = Field(default=None, max_length=40)
    gender: str = Field(default="", max_length=20)
    birth_date: date | None = None
    birth_place: str | None = Field(default=None, max_length=120)


class MarkWrite(BaseModel):
    student_id: int = Field(gt=0)
    assessment_id: int = Field(gt=0)
    official: float | None = Field(default=None, ge=0, le=20)
    integrated: float | None = Field(default=None, ge=0, le=20)


class ActivityWrite(BaseModel):
    student_id: int = Field(gt=0)
    semester_id: int = Field(gt=0)
    participation: float = Field(ge=0)
    behavior: float = Field(ge=0)
    absence: float = Field(ge=0)
    notebook: float = Field(ge=0)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    class_id: int
    first_name: str
    last_name: str
    massar_code: str | None
    gender: str
    birth_date: date | None
    birth_place: str | None
    status: str


class ImportRow(BaseModel):
    row: int = Field(ge=1)
    massar_code: str = Field(min_length=1, max_length=40)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    gender: str = Field(default="", max_length=20)
    birth_date: date | None = None
    birth_place: str | None = Field(default=None, max_length=120)
    status: str

    @field_validator("status")
    @classmethod
    def only_import_valid_rows(cls, value: str) -> str:
        if value != "valid":
            raise ValueError("Only validated rows may be confirmed.")
        return value


class ImportConfirmation(BaseModel):
    class_id: int = Field(gt=0)
    rows: list[ImportRow] = Field(max_length=10000)


class StudentUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    massar_code: str | None = Field(default=None, max_length=40)
    gender: str | None = Field(default=None, max_length=20)
    birth_date: date | None = None
    birth_place: str | None = Field(default=None, max_length=120)
    status: str | None = Field(default=None, pattern="^(active|archived)$")


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    code: str = Field(default="", max_length=32)


class SemesterCreate(BaseModel):
    class_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=80)
    position: int = Field(ge=1)


class AssessmentCreate(BaseModel):
    semester_id: int = Field(gt=0)
    subject_id: int | None = Field(default=None, gt=0)
    name: str = Field(min_length=1, max_length=120)
    kind: str = Field(default="exam", max_length=30)


class ClassSubjectWrite(BaseModel):
    class_id: int = Field(gt=0)
    subject_id: int = Field(gt=0)
