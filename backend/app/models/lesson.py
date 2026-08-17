from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from sqlalchemy import JSON, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    topic: Mapped[str] = mapped_column(String(160), index=True)
    cefr_level: Mapped[str] = mapped_column(String(2), index=True)
    display_mode: Mapped[str] = mapped_column(String(16))
    model_name: Mapped[str] = mapped_column(String(120))
    title_en: Mapped[str] = mapped_column(String(240))
    title_zh: Mapped[str] = mapped_column(String(240))
    content: Mapped[dict[str, Any]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), index=True
    )

