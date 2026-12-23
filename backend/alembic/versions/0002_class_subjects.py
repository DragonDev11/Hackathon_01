"""Associate teaching subjects with classes and assessments."""

import sqlalchemy as sa

from alembic import op

revision = "0002_class_subjects"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "class_subjects",
        sa.Column(
            "class_id",
            sa.Integer(),
            sa.ForeignKey("classrooms.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "subject_id",
            sa.Integer(),
            sa.ForeignKey("subjects.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )
    op.add_column("assessments", sa.Column("subject_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_assessments_subject_id_subjects",
        "assessments",
        "subjects",
        ["subject_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index("ix_assessments_subject_id", "assessments", ["subject_id"])


def downgrade() -> None:
    op.drop_index("ix_assessments_subject_id", table_name="assessments")
    op.drop_constraint(
        "fk_assessments_subject_id_subjects", "assessments", type_="foreignkey"
    )
    op.drop_column("assessments", "subject_id")
    op.drop_table("class_subjects")
