from threading import Lock

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


class NewTask(BaseModel):
    title: str


def create_app() -> FastAPI:
    app = FastAPI()
    titles: list[str] = []
    lock = Lock()

    @app.post("/tasks", status_code=201)
    def create(task: NewTask) -> dict[str, str]:
        title = task.title.strip()
        if not title:
            raise HTTPException(400, "Title is required")
        with lock:
            titles.append(title)
        return {"title": title}

    @app.get("/tasks")
    def list_tasks() -> list[str]:
        with lock:
            return titles.copy()

    return app


app = create_app()
