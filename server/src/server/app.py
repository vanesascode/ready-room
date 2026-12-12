from dataclasses import asdict
from pathlib import Path

from fastapi import FastAPI, HTTPException

from server.config import load_data_dir
from server.script_store import InterviewNotFound, ScriptUnreadable, read_script


def create_app(data_dir: Path | None = None) -> FastAPI:
    app = FastAPI(title="Interview assistant")
    app.state.data_dir = data_dir if data_dir is not None else load_data_dir()

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/entrevistas/{interview_id}/guion")
    def get_script(interview_id: str) -> dict[str, object]:
        try:
            script = read_script(app.state.data_dir, interview_id)
        except InterviewNotFound:
            raise HTTPException(status_code=404, detail="Interview not found")
        except ScriptUnreadable as error:
            raise HTTPException(status_code=500, detail=str(error))
        return {
            "markdown": script.markdown,
            "pieces": [asdict(piece) for piece in script.pieces],
        }

    return app
