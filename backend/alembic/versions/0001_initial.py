"""Initial teacher workspace schema."""

import sqlalchemy as sa

from alembic import op

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "teachers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.UniqueConstraint("email"),
    )
    op.create_table(
        "subjects",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False, unique=True),
        sa.Column("code", sa.String(32), nullable=False, server_default=""),
    )
    op.create_table(
        "classrooms",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("level", sa.String(80), nullable=False, server_default=""),
        sa.Column(
            "academic_year", sa.String(20), nullable=False, server_default="2026–2027"
        ),
        sa.UniqueConstraint("name", "academic_year", name="uq_class_name_year"),
    )
    op.create_table(
        "students",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "class_id",
            sa.Integer(),
            sa.ForeignKey("classrooms.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("massar_code", sa.String(40)),
        sa.Column("first_name", sa.String(100), nullable=False),
        sa.Column("last_name", sa.String(100), nullable=False),
        sa.Column("gender", sa.String(20), nullable=False, server_default=""),
        sa.Column("status", sa.String(20), nullable=False, server_default="active"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("class_id", "massar_code", name="uq_student_class_massar"),
    )
    op.create_index("ix_students_class_id", "students", ["class_id"])
    op.create_table(
        "semesters",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "class_id",
            sa.Integer(),
            sa.ForeignKey("classrooms.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False, server_default="1"),
    )
    op.create_index("ix_semesters_class_id", "semesters", ["class_id"])
    op.create_table(
        "assessments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "semester_id",
            sa.Integer(),
            sa.ForeignKey("semesters.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("kind", sa.String(30), nullable=False, server_default="exam"),
        sa.Column("position", sa.Integer(), nullable=False, server_default="1"),
    )
    op.create_index("ix_assessments_semester_id", "assessments", ["semester_id"])
    op.create_table(
        "marks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "student_id",
            sa.Integer(),
            sa.ForeignKey("students.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "assessment_id",
            sa.Integer(),
            sa.ForeignKey("assessments.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("official", sa.Float()),
        sa.Column("integrated", sa.Float()),
        sa.UniqueConstraint(
            "student_id", "assessment_id", name="uq_mark_student_assessment"
        ),
    )
    op.create_index("ix_marks_student_id", "marks", ["student_id"])
    op.create_index("ix_marks_assessment_id", "marks", ["assessment_id"])
    op.create_table(
        "activity_scores",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "student_id",
            sa.Integer(),
            sa.ForeignKey("students.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "semester_id",
            sa.Integer(),
            sa.ForeignKey("semesters.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("participation", sa.Float(), nullable=False, server_default="0"),
        sa.Column("behavior", sa.Float(), nullable=False, server_default="0"),
        sa.Column("absence", sa.Float(), nullable=False, server_default="0"),
        sa.Column("notebook", sa.Float(), nullable=False, server_default="0"),
        sa.UniqueConstraint(
            "student_id", "semester_id", name="uq_activity_student_semester"
        ),
    )
    op.create_index("ix_activity_scores_student_id", "activity_scores", ["student_id"])
    op.create_index(
        "ix_activity_scores_semester_id", "activity_scores", ["semester_id"]
    )


def downgrade() -> None:
    op.drop_table("activity_scores")
    op.drop_table("marks")
    op.drop_table("assessments")
    op.drop_table("semesters")
    op.drop_table("students")
    op.drop_table("classrooms")
    op.drop_table("subjects")
    op.drop_table("teachers")
