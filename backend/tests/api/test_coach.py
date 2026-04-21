"""Tests for coach endpoints."""

from unittest.mock import patch

from fastapi.testclient import TestClient


def test_chat_requires_api_key(client: TestClient) -> None:
    response = client.post(
        "/api/v1/coach/chat",
        json={"event_id": 1, "message": "hello", "provider": None, "api_key": None},
    )
    assert response.status_code == 400
    assert "LLM API key" in response.json()["detail"]


def test_chat_requires_provider(client: TestClient) -> None:
    response = client.post(
        "/api/v1/coach/chat",
        json={"event_id": 1, "message": "hello", "provider": None, "api_key": "sk-test"},
    )
    assert response.status_code == 400


def test_get_messages_empty(client: TestClient) -> None:
    response = client.get("/api/v1/coach/messages?event_id=999999")
    assert response.status_code == 200
    assert response.json() == []


def test_chat_returns_reply(client: TestClient) -> None:
    with patch("trainpath.api.v1.coach.call_llm", return_value="Great question!") as mock_llm:
        with patch("trainpath.api.v1.coach._try_update_memory"):
            response = client.post(
                "/api/v1/coach/chat",
                json={
                    "event_id": 999998,
                    "message": "How is my training?",
                    "provider": "anthropic",
                    "api_key": "sk-ant-test",
                },
            )
    assert response.status_code == 200
    assert response.json()["reply"] == "Great question!"
    mock_llm.assert_called_once()


def test_chat_persists_messages(client: TestClient) -> None:
    event_id = 4242
    with patch("trainpath.api.v1.coach.call_llm", return_value="Keep it up!"):
        with patch("trainpath.api.v1.coach._try_update_memory"):
            client.post(
                "/api/v1/coach/chat",
                json={
                    "event_id": event_id,
                    "message": "Am I on track?",
                    "provider": "openai",
                    "api_key": "sk-test",
                },
            )

    response = client.get(f"/api/v1/coach/messages?event_id={event_id}")
    assert response.status_code == 200
    messages = response.json()
    assert len(messages) >= 2
    assert messages[-2]["role"] == "user"
    assert messages[-2]["content"] == "Am I on track?"
    assert messages[-1]["role"] == "coach"
    assert messages[-1]["content"] == "Keep it up!"
