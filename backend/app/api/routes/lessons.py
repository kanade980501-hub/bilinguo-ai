from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select

from app.api.dependencies import DatabaseSession, OllamaService
from app.models.lesson import Lesson
from app.schemas.lesson import (
    LessonGenerationRequest,
    LessonListResponse,
    LessonResponse,
)
from app.services.ollama import OllamaGenerationError, OllamaUnavailableError

router = APIRouter(prefix="/lessons", tags=["lessons"])


@router.get("", response_model=LessonListResponse)
async def list_lessons(
    session: DatabaseSession,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> LessonListResponse:
    total = await session.scalar(select(func.count()).select_from(Lesson))
    result = await session.scalars(
        select(Lesson).order_by(Lesson.created_at.desc()).limit(limit)
    )
    items = [LessonResponse.model_validate(lesson) for lesson in result.all()]
    return LessonListResponse(items=items, total=total or 0)


@router.post("/generate", response_model=LessonResponse, status_code=status.HTTP_201_CREATED)
async def generate_lesson(
    request: LessonGenerationRequest,
    session: DatabaseSession,
    ollama: OllamaService,
) -> LessonResponse:
    try:
        generated = await ollama.generate_lesson(request.topic, request.cefr_level)
    except OllamaUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except OllamaGenerationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    lesson = Lesson(
        topic=request.topic,
        cefr_level=request.cefr_level.value,
        display_mode=request.display_mode.value,
        model_name=ollama.model,
        title_en=generated.title_en,
        title_zh=generated.title_zh,
        content=generated.model_dump(mode="json"),
    )
    session.add(lesson)
    await session.commit()
    await session.refresh(lesson)
    return LessonResponse.model_validate(lesson)
