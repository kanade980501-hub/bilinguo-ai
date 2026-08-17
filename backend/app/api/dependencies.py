from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.session import get_db_session
from app.services.ollama import OllamaClient

DatabaseSession = Annotated[AsyncSession, Depends(get_db_session)]


def get_ollama_client() -> OllamaClient:
    settings = get_settings()
    return OllamaClient(
        base_url=settings.ollama_base_url,
        model=settings.ollama_model,
        timeout_seconds=settings.ollama_timeout_seconds,
    )


OllamaService = Annotated[OllamaClient, Depends(get_ollama_client)]

