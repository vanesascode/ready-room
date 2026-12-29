from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, StrictBool

from server.ai.errors import add_ai_error_handlers
from server.ai.gateway import AiGateway, AiStatus
from server.ai.llm_client import AnthropicClient
from server.ai.switch import AiSwitch
from server.app_config import load_app_config
from server.config import load_api_key, load_data_dir
from server.events.client_events import ClientEvent
from server.events.event_log import append_event
from server.interviews.context_store import ContextName, read_context, save_context
from server.interviews.script_store import (
    DiskFull,
    InterviewNotFound,
    InvalidScriptText,
    RevisionConflict,
    ScriptNotWritable,
    ScriptUnreadable,
    list_interviews,
    read_script,
    save_script,
)


class SaveScriptRequest(BaseModel):
    revision: str
    markdown: str
    backup: bool = False


class SaveContextRequest(BaseModel):
    revision: str
    text: str


class AiSwitchRequest(BaseModel):
    enabled: StrictBool


@contextmanager
def _store_errors() -> Iterator[None]:
    try:
        yield
    except InterviewNotFound:
        raise HTTPException(status_code=404, detail="Interview not found")
    except RevisionConflict:
        raise HTTPException(
            status_code=409, detail="The text changed since it was loaded"
        )
    except InvalidScriptText as error:
        raise HTTPException(status_code=422, detail=str(error))
    except DiskFull as error:
        raise HTTPException(status_code=507, detail=str(error))
    except (ScriptNotWritable, ScriptUnreadable) as error:
        raise HTTPException(status_code=500, detail=str(error))


def create_app(data_dir: Path | None = None) -> FastAPI:
    app = FastAPI(title="Interview assistant")
    app.state.data_dir = data_dir if data_dir is not None else load_data_dir()
    app.state.config = load_app_config(app.state.data_dir)
    api_key = load_api_key()
    app.state.gateway = AiGateway(
        app.state.data_dir,
        AiSwitch(app.state.data_dir),
        AnthropicClient(api_key) if api_key is not None else None,
    )
    add_ai_error_handlers(app)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/gasto")
    def get_spend() -> AiStatus:
        return app.state.gateway.status()

    @app.put("/api/ia")
    def put_ai_switch(body: AiSwitchRequest) -> AiStatus:
        app.state.gateway.set_enabled(body.enabled)
        return app.state.gateway.status()

    @app.post("/api/eventos", status_code=204)
    def post_event(body: ClientEvent) -> None:
        append_event(
            app.state.data_dir,
            body.event,
            body.model_dump(exclude={"event"}),
            datetime.now(UTC),
        )

    @app.get("/api/entrevistas")
    def get_interviews() -> dict[str, list[str]]:
        return {"interviews": list_interviews(app.state.data_dir)}

    @app.get("/api/entrevistas/{interview_id}/guion")
    def get_script(interview_id: str) -> dict[str, object]:
        with _store_errors():
            return asdict(read_script(app.state.data_dir, interview_id))

    @app.put("/api/entrevistas/{interview_id}/guion")
    def put_script(interview_id: str, body: SaveScriptRequest) -> dict[str, object]:
        with _store_errors():
            script = save_script(
                app.state.data_dir,
                interview_id,
                body.markdown,
                body.revision,
                force_backup=body.backup,
            )
        return {
            "revision": script.revision,
            "pieces": [asdict(piece) for piece in script.pieces],
            "guardadoEn": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        }

    @app.get("/api/entrevistas/{interview_id}/{name}")
    def get_context(interview_id: str, name: ContextName) -> dict[str, str]:
        with _store_errors():
            return asdict(read_context(app.state.data_dir, interview_id, name))

    @app.put("/api/entrevistas/{interview_id}/{name}")
    def put_context(
        interview_id: str, name: ContextName, body: SaveContextRequest
    ) -> dict[str, str]:
        with _store_errors():
            saved = save_context(
                app.state.data_dir, interview_id, name, body.text, body.revision
            )
        return {"revision": saved.revision}

    return app
