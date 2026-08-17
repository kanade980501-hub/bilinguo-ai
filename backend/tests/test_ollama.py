import asyncio
import json

import httpx

from app.schemas.lesson import CefrLevel, GeneratedLesson
from app.services.ollama import OllamaClient
from tests.conftest import SAMPLE_LESSON


def test_ollama_uses_schema_and_validates_response() -> None:
    captured_payload: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured_payload.update(json.loads(request.content))
        return httpx.Response(
            200,
            json={"message": {"content": SAMPLE_LESSON.model_dump_json()}},
        )

    transport = httpx.MockTransport(handler)

    async def run() -> GeneratedLesson:
        async with httpx.AsyncClient(
            transport=transport, base_url="http://ollama.test"
        ) as http_client:
            client = OllamaClient(
                "http://ollama.test",
                "test-model",
                1,
                http_client=http_client,
            )
            return await client.generate_lesson("travel experiences", CefrLevel.B1)

    result = asyncio.run(run())

    assert result.title_en == SAMPLE_LESSON.title_en
    assert captured_payload["format"] == GeneratedLesson.model_json_schema()
    assert captured_payload["stream"] is False
    assert captured_payload["think"] is False


def test_plain_http_ollama_does_not_load_a_tls_ca_bundle(monkeypatch) -> None:
    captured_client_options: dict[str, object] = {}

    class FakeAsyncClient:
        def __init__(self, **kwargs: object) -> None:
            captured_client_options.update(kwargs)

        async def __aenter__(self) -> "FakeAsyncClient":
            return self

        async def __aexit__(self, *args: object) -> None:
            return None

        async def request(self, method: str, path: str, **kwargs: object) -> httpx.Response:
            request = httpx.Request(method, f"http://127.0.0.1:11434{path}")
            return httpx.Response(200, request=request, json={"models": []})

    monkeypatch.setattr(httpx, "AsyncClient", FakeAsyncClient)

    async def run() -> tuple[bool, str]:
        client = OllamaClient("http://127.0.0.1:11434", "test-model", 1)
        return await client.health()

    asyncio.run(run())

    assert captured_client_options["verify"] is False
