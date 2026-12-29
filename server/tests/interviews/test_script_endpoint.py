import hashlib
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server.app import create_app
from server.interviews.script_store import SCRIPT_FILE
from server.seed_example import EXAMPLE_SCRIPT

SCRIPT_PATH = "/api/entrevistas/ejemplo/guion"


def client_with_example(data_dir: Path) -> TestClient:
    folder = data_dir / "ejemplo"
    folder.mkdir()
    (folder / SCRIPT_FILE).write_text(
        EXAMPLE_SCRIPT.read_text(encoding="utf-8"), encoding="utf-8"
    )
    return TestClient(create_app(data_dir))


def test_returns_the_markdown_and_the_pieces(tmp_path: Path) -> None:
    response = client_with_example(tmp_path).get(SCRIPT_PATH)
    assert response.status_code == 200
    body = response.json()
    assert body["markdown"] == EXAMPLE_SCRIPT.read_text(encoding="utf-8")
    assert len(body["pieces"]) == 18
    assert body["pieces"][0] == {"id": "1", "title": "Quién soy"}


def test_interview_without_script_returns_no_pieces(tmp_path: Path) -> None:
    (tmp_path / "ejemplo").mkdir()
    response = TestClient(create_app(tmp_path)).get(SCRIPT_PATH)
    assert response.status_code == 200
    assert response.json() == {
        "markdown": "",
        "pieces": [],
        "revision": hashlib.sha256(b"").hexdigest(),
    }


def test_unknown_interview_is_a_404(tmp_path: Path) -> None:
    response = TestClient(create_app(tmp_path)).get("/api/entrevistas/nope/guion")
    assert response.status_code == 404
    assert response.json() == {"detail": "Interview not found"}


def test_an_invalid_interview_id_is_a_404(tmp_path: Path) -> None:
    response = TestClient(create_app(tmp_path)).get("/api/entrevistas/bad.id/guion")
    assert response.status_code == 404


@pytest.mark.parametrize("method", ["POST", "PATCH", "DELETE"])
def test_there_is_no_route_that_writes_the_script(tmp_path: Path, method: str) -> None:
    client = client_with_example(tmp_path)
    before = (tmp_path / "ejemplo" / SCRIPT_FILE).read_bytes()
    response = client.request(method, SCRIPT_PATH, json={"markdown": "x"})
    assert response.status_code == 405
    assert (tmp_path / "ejemplo" / SCRIPT_FILE).read_bytes() == before


def test_a_script_that_cannot_be_read_gives_a_clear_error(tmp_path: Path) -> None:
    folder = tmp_path / "ejemplo"
    folder.mkdir()
    (folder / SCRIPT_FILE).write_bytes(b"## 1 \xe9\n")
    response = TestClient(create_app(tmp_path)).get(SCRIPT_PATH)
    assert response.status_code == 500
    assert response.json() == {"detail": "Script file is not valid UTF-8"}
