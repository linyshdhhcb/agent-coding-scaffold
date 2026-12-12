from fastapi.testclient import TestClient
from task_service.api import create_app


def test_create_list_and_reject() -> None:
    with TestClient(create_app()) as client:
        assert client.post("/tasks", json={"title": " one "}).status_code == 201
        assert client.get("/tasks").json() == ["one"]
        assert client.post("/tasks", json={"title": "  "}).status_code == 400
