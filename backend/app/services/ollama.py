from typing import Any

import httpx
from pydantic import ValidationError

from app.schemas.lesson import CefrLevel, GeneratedLesson
from app.services.prompts import SYSTEM_PROMPT, build_lesson_prompt


class OllamaUnavailableError(RuntimeError):
    pass


class OllamaGenerationError(RuntimeError):
    pass


class OllamaClient:
    def __init__(
        self,
        base_url: str,
        model: str,
        timeout_seconds: float,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout_seconds = timeout_seconds
        self._http_client = http_client

    async def _request(self, method: str, path: str, **kwargs: Any) -> httpx.Response:
        try:
            if self._http_client is not None:
                response = await self._http_client.request(method, path, **kwargs)
            else:
                async with httpx.AsyncClient(
                    base_url=self.base_url,
                    timeout=self.timeout_seconds,
                    # Ollama's default local endpoint is plain HTTP. Avoid loading a
                    # CA bundle for that path, which is unnecessary and can fail in
                    # a PyInstaller one-file executable after extraction.
                    verify=self.base_url.lower().startswith("https://"),
                ) as client:
                    response = await client.request(method, path, **kwargs)
            response.raise_for_status()
            return response
        except (httpx.ConnectError, httpx.TimeoutException) as exc:
            raise OllamaUnavailableError(f"Cannot reach Ollama at {self.base_url}") from exc
        except httpx.HTTPStatusError as exc:
            raise OllamaGenerationError(
                f"Ollama returned HTTP {exc.response.status_code}"
            ) from exc

    async def health(self) -> tuple[bool, str]:
        try:
            response = await self._request("GET", "/api/tags")
            model_names = [item.get("name", "") for item in response.json().get("models", [])]
        except (OllamaUnavailableError, OllamaGenerationError, ValueError) as exc:
            return False, str(exc)

        if self.model in model_names:
            return True, f"Ollama is up; model {self.model} is installed"
        return False, f"Ollama is up; model {self.model} is not installed"

    async def generate_lesson(self, topic: str, cefr_level: CefrLevel) -> GeneratedLesson:
        schema = GeneratedLesson.model_json_schema()
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": build_lesson_prompt(topic, cefr_level)},
            ],
            "stream": False,
            "think": False,
            "format": schema,
            "keep_alive": "10m",
            "options": {"temperature": 0.1, "num_predict": 2048},
        }

        response = await self._request("POST", "/api/chat", json=payload)
        try:
            content = response.json()["message"]["content"]
            return GeneratedLesson.model_validate_json(content)
        except (KeyError, TypeError, ValueError, ValidationError) as exc:
            raise OllamaGenerationError("Ollama returned an invalid lesson payload") from exc
