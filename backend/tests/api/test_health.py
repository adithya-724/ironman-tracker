"""Tests for the /health endpoint."""

from fastapi.testclient import TestClient


def test_health_returns_ok(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "version" in payload
    assert "timestamp" in payload


def test_health_version_matches_package(client: TestClient) -> None:
    from trainpath import __version__

    response = client.get("/api/v1/health")

    assert response.json()["version"] == __version__
