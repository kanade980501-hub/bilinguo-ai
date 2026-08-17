from typing import Literal

from pydantic import BaseModel


class ComponentHealth(BaseModel):
    status: Literal["up", "down"]
    detail: str


class HealthResponse(BaseModel):
    status: Literal["ready", "degraded"]
    api: ComponentHealth
    database: ComponentHealth
    ollama: ComponentHealth
    model: str

