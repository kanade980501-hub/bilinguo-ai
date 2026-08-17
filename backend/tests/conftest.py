import os

import pytest
from fastapi.testclient import TestClient

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["AUTO_CREATE_TABLES"] = "true"
os.environ["OLLAMA_MODEL"] = "test-model"

from app.api.dependencies import get_ollama_client  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas.lesson import CefrLevel, GeneratedLesson  # noqa: E402
from app.services.ollama import OllamaClient  # noqa: E402

SAMPLE_LESSON = GeneratedLesson.model_validate(
    {
        "title_en": "Present Perfect for Life Experiences",
        "title_zh": "用現在完成式談人生經驗",
        "objective_en": "Talk about experiences without saying exactly when they happened.",
        "objective_zh": "能談論經驗，而不必指出事情發生的確切時間。",
        "explanation_en": "Use have or has plus a past participle for an experience up to now.",
        "explanation_zh": "使用 have 或 has 加上過去分詞，表達截至目前為止的經驗。",
        "examples": [
            {
                "english": "I have visited Tainan twice.",
                "chinese": "我去過台南兩次。",
                "note_en": "The exact dates are not important.",
                "note_zh": "重點不在確切日期。",
            },
            {
                "english": "She has never tried surfing.",
                "chinese": "她從來沒有嘗試過衝浪。",
                "note_en": "Never goes before the past participle.",
                "note_zh": "never 放在過去分詞之前。",
            },
        ],
        "quiz": [
            {
                "question_en": "Which sentence is correct?",
                "question_zh": "哪一個句子正確？",
                "options": [
                    "I have seen that film.",
                    "I has seen that film.",
                    "I have saw that film.",
                    "I seeing that film.",
                ],
                "answer_index": 0,
                "explanation_en": "Use have with I and the participle seen.",
                "explanation_zh": "I 搭配 have，see 的過去分詞是 seen。",
            },
            {
                "question_en": "Complete: She ___ never flown alone.",
                "question_zh": "完成句子：She ___ never flown alone.",
                "options": ["have", "has", "is", "did"],
                "answer_index": 1,
                "explanation_en": "Third-person singular takes has.",
                "explanation_zh": "第三人稱單數搭配 has。",
            },
            {
                "question_en": "Which word fits: Have you ___ eaten here?",
                "question_zh": "哪個字適合：Have you ___ eaten here?",
                "options": ["ever", "yesterday", "ago", "last"],
                "answer_index": 0,
                "explanation_en": "Ever asks about any time in your life.",
                "explanation_zh": "ever 用來詢問人生中是否曾有過這個經驗。",
            },
        ],
    }
)


class FakeOllamaClient(OllamaClient):
    def __init__(self) -> None:
        super().__init__("http://ollama.test", "test-model", 1)

    async def health(self) -> tuple[bool, str]:
        return True, "Ollama is up; model test-model is installed"

    async def generate_lesson(self, topic: str, cefr_level: CefrLevel) -> GeneratedLesson:
        return SAMPLE_LESSON


@pytest.fixture
def client() -> TestClient:
    app.dependency_overrides[get_ollama_client] = FakeOllamaClient
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

