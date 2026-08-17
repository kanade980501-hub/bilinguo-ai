from fastapi.testclient import TestClient


def test_health_reports_all_components(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ready"
    assert body["database"]["status"] == "up"
    assert body["ollama"]["status"] == "up"
    assert body["model"] == "test-model"


def test_generate_then_list_lesson(client: TestClient) -> None:
    response = client.post(
        "/api/v1/lessons/generate",
        json={
            "topic": "present perfect for life experiences",
            "cefr_level": "B1",
            "display_mode": "bilingual",
        },
    )

    assert response.status_code == 201
    lesson = response.json()
    assert lesson["cefr_level"] == "B1"
    assert lesson["model_name"] == "test-model"
    assert len(lesson["content"]["quiz"]) == 3

    list_response = client.get("/api/v1/lessons")
    assert list_response.status_code == 200
    listing = list_response.json()
    assert listing["total"] >= 1
    assert listing["items"][0]["id"] == lesson["id"]


def test_generation_request_is_validated(client: TestClient) -> None:
    response = client.post(
        "/api/v1/lessons/generate",
        json={"topic": "x", "cefr_level": "B9", "display_mode": "bilingual"},
    )

    assert response.status_code == 422

