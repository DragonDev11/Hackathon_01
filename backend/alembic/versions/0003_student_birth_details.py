"""Add the optional student birth details present in the Massar roster."""

import sqlalchemy as sa

from alembic import op

revision = "0003_student_birth_details"
down_revision = "0002_class_subjects"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("students", sa.Column("birth_date", sa.Date(), nullable=True))
    op.add_column("students", sa.Column("birth_place", sa.String(120), nullable=True))


def downgrade() -> None:
    op.drop_column("students", "birth_place")
    op.drop_column("students", "birth_date")
