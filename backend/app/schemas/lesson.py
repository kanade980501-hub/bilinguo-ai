from datetime import datetime
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


class CefrLevel(StrEnum):
    A1 = "A1"
    A2 = "A2"
    B1 = "B1"
    B2 = "B2"
    C1 = "C1"
    C2 = "C2"


class DisplayMode(StrEnum):
    IMMERSION = "immersion"
    BILINGUAL = "bilingual"


class LessonGenerationRequest(BaseModel):
    topic: Annotated[str, Field(min_length=2, max_length=160)]
    cefr_level: CefrLevel = CefrLevel.B1
    display_mode: DisplayMode = DisplayMode.BILINGUAL


class LessonExample(BaseModel):
    english: Annotated[str, Field(min_length=1)]
    chinese: Annotated[str, Field(min_length=1)]
    note_en: Annotated[str, Field(min_length=1)]
    note_zh: Annotated[str, Field(min_length=1)]


class QuizQuestion(BaseModel):
    question_en: Annotated[str, Field(min_length=1)]
    question_zh: Annotated[str, Field(min_length=1)]
    options: Annotated[list[str], Field(min_length=4, max_length=4)]
    answer_index: Annotated[int, Field(ge=0, le=3)]
    explanation_en: Annotated[str, Field(min_length=1)]
    explanation_zh: Annotated[str, Field(min_length=1)]


class GeneratedLesson(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title_en: Annotated[str, Field(min_length=1, max_length=240)]
    title_zh: Annotated[str, Field(min_length=1, max_length=240)]
    objective_en: Annotated[str, Field(min_length=1)]
    objective_zh: Annotated[str, Field(min_length=1)]
    explanation_en: Annotated[str, Field(min_length=1)]
    explanation_zh: Annotated[str, Field(min_length=1)]
    examples: Annotated[list[LessonExample], Field(min_length=2, max_length=3)]
    quiz: Annotated[list[QuizQuestion], Field(min_length=3, max_length=3)]


class LessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    topic: str
    cefr_level: CefrLevel
    display_mode: DisplayMode
    model_name: str
    content: GeneratedLesson
    created_at: datetime


class LessonListResponse(BaseModel):
    items: list[LessonResponse]
    total: int

