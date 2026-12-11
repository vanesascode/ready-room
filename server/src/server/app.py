from pathlib import Path

from fastapi import FastAPI

from server.config import load_data_dir


def create_app(data_dir: Path | None = None) -> FastAPI:
    app = FastAPI(title="Interview assistant")
    app.state.data_dir = data_dir if data_dir is not None else load_data_dir()

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
