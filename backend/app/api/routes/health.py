import asyncio

from fastapi import APIRouter
from sqlalchemy import text

from app.api.dependencies import DatabaseSession, OllamaService
from app.core.config import get_settings
from app.schemas.health import ComponentHealth, HealthResponse

router = APIRouter(tags=["health"])


async def check_database(session: DatabaseSession) -> tuple[bool, str]:
    try:
        await session.execute(text("SELECT 1"))
        return True, "Database connection succeeded"
    except Exception as exc:  # health probes must report failures rather than raise them
        return False, f"Database connection failed: {type(exc).__name__}"


@router.get("/health", response_model=HealthResponse)
async def health(session: DatabaseSession, ollama: OllamaService) -> HealthResponse:
    database_result, ollama_result = await asyncio.gather(
        check_database(session),
        ollama.health(),
    )
    database_ok, database_detail = database_result
    ollama_ok, ollama_detail = ollama_result
    settings = get_settings()

    return HealthResponse(
        status="ready" if database_ok and ollama_ok else "degraded",
        api=ComponentHealth(status="up", detail="FastAPI is accepting requests"),
        database=ComponentHealth(
            status="up" if database_ok else "down", detail=database_detail
        ),
        ollama=ComponentHealth(status="up" if ollama_ok else "down", detail=ollama_detail),
        model=settings.ollama_model,
    )

