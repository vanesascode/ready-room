import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server.app import create_app
from server.events.event_log import EVENTS_FILE, read_events

URL = "/api/eventos"
QUESTION = {"interview": "demo", "simulation": "2027-01-04-1", "question": 3}
OPENED = {"event": "section_opened", "interview": "demo", "piece": "7"}


@pytest.mark.parametrize(
    "event",
    [
        OPENED,
        {"event": "question_shown", **QUESTION},
        {"event": "found_marked", **QUESTION, "elapsed_ms": 800},
        {
            "event": "save_failed",
            "interview": "demo",
            "text": "guion",
            "reason": "error",
        },
        {"event": "note", "interview": "demo", "text": "Pregunta mala: ñ"},
    ],
)
def test_an_event_from_the_page_is_added_with_its_date(
    tmp_path: Path, event: dict[str, object]
) -> None:
    client = TestClient(create_app(tmp_path))
    assert client.post(URL, json=OPENED).status_code == 204
    before = (tmp_path / EVENTS_FILE).read_bytes()
    assert client.post(URL, json=event).status_code == 204
    content = (tmp_path / EVENTS_FILE).read_bytes()
    assert content.startswith(before)
    saved = json.loads(content.splitlines()[-1])
    assert saved.pop("at").endswith("Z")
    assert saved == event
    assert len(read_events(tmp_path)) == 2


@pytest.mark.parametrize(
    "event",
    [
        {"event": "ai_call", "interview": "demo", "cost_eur": 0},
        {"event": "ai_call_started", "interview": "demo"},
        {"event": "kill_switch", "interview": "demo", "enabled": True},
        {"event": "cost_block", "interview": "demo"},
        {"event": "backup_created", "interview": "demo"},
        {"event": "other", "interview": "demo"},
        {**OPENED, "cost_eur": 0},
        {**OPENED, "at": "2020-01-01T00:00:00Z"},
        {**OPENED, "piece": "Mi respuesta"},
        {**OPENED, "piece": 7},
        {**OPENED, "interview": "../otra"},
        {"event": "question_shown", **QUESTION, "question": 0},
        {"event": "found_marked", **QUESTION},
        {"event": "found_marked", **QUESTION, "elapsed_ms": -1},
        {"event": "note", "interview": "demo", "text": ""},
        {"event": "note", "interview": "demo", "text": "a" * 1001},
    ],
)
def test_anything_else_is_rejected_and_not_saved(
    tmp_path: Path, event: dict[str, object]
) -> None:
    client = TestClient(create_app(tmp_path))
    assert client.post(URL, json=event).status_code == 422
    assert not (tmp_path / EVENTS_FILE).exists()


def test_a_log_that_cannot_be_written_is_reported(tmp_path: Path) -> None:
    client = TestClient(create_app(tmp_path))
    (tmp_path / EVENTS_FILE).mkdir()
    assert client.post(URL, json=OPENED).status_code == 500
