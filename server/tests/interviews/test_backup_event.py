import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

from server.events.event_log import EVENTS_FILE
from server.interviews.script_store import (
    BACKUP_FOLDER,
    SCRIPT_FILE,
    read_script,
    save_script,
)

NOW = datetime(2026, 12, 28, 10, 0)


def save(data_dir: Path, markdown: str, at: datetime = NOW) -> None:
    revision = read_script(data_dir, "demo").revision
    save_script(data_dir, "demo", markdown, revision, now=lambda: at)


def make_interview(data_dir: Path) -> Path:
    folder = data_dir / "demo"
    folder.mkdir()
    (folder / SCRIPT_FILE).write_text("## 1 Secreto\n", encoding="utf-8")
    return folder


def test_only_a_save_that_makes_a_copy_is_recorded(tmp_path: Path) -> None:
    make_interview(tmp_path)
    save(tmp_path, "## 1 Dos\n")
    save(tmp_path, "## 1 Tres\n", NOW + timedelta(minutes=1))
    lines = (tmp_path / EVENTS_FILE).read_text(encoding="utf-8").splitlines()
    assert [json.loads(line) for line in lines] == [
        {
            "interview": "demo",
            "file": "guion-2026-12-28-100000.md",
            "at": NOW.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "event": "backup_created",
        }
    ]


def test_a_log_that_cannot_be_written_does_not_stop_the_save(tmp_path: Path) -> None:
    folder = make_interview(tmp_path)
    (tmp_path / EVENTS_FILE).mkdir()
    save(tmp_path, "## 1 Dos\n")
    assert (folder / SCRIPT_FILE).read_text(encoding="utf-8") == "## 1 Dos\n"
    assert len(list((folder / BACKUP_FOLDER).iterdir())) == 1
