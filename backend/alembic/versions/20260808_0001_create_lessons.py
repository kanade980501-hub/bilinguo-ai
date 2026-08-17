"""Create lessons table.

Revision ID: 20260808_0001
Revises:
Create Date: 2026-08-08
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20260808_0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "lessons",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("topic", sa.String(length=160), nullable=False),
        sa.Column("cefr_level", sa.String(length=2), nullable=False),
        sa.Column("display_mode", sa.String(length=16), nullable=False),
        sa.Column("model_name", sa.String(length=120), nullable=False),
        sa.Column("title_en", sa.String(length=240), nullable=False),
        sa.Column("title_zh", sa.String(length=240), nullable=False),
        sa.Column("content", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_lessons_cefr_level", "lessons", ["cefr_level"])
    op.create_index("ix_lessons_created_at", "lessons", ["created_at"])
    op.create_index("ix_lessons_topic", "lessons", ["topic"])


def downgrade() -> None:
    op.drop_index("ix_lessons_topic", table_name="lessons")
    op.drop_index("ix_lessons_created_at", table_name="lessons")
    op.drop_index("ix_lessons_cefr_level", table_name="lessons")
    op.drop_table("lessons")

