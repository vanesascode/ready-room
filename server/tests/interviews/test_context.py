import errno
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server.app import create_app
from server.interviews import script_store
from server.interviews.script_store import SCRIPT_FILE

NAMES = ["contexto", "cv", "oferta"]


def path_of(name: str, interview: str = "demo") -> str:
    return f"/api/entrevistas/{interview}/{name}"


def make_client(data_dir: Path) -> TestClient:
    for interview in ["demo", "otra"]:
        (data_dir / interview).mkdir()
        (data_dir / interview / SCRIPT_FILE).write_text("## 1 Uno\n", encoding="utf-8")
    return TestClient(create_app(data_dir))


def save(client: TestClient, name: str, text: str) -> None:
    revision = client.get(path_of(name)).json()["revision"]
    response = client.put(path_of(name), json={"revision": revision, "text": text})
    assert response.status_code == 200


@pytest.mark.parametrize("name", NAMES)
def test_a_text_that_was_never_saved_is_empty(tmp_path: Path, name: str) -> None:
    response = make_client(tmp_path).get(path_of(name))
    assert response.status_code == 200
    assert response.json()["text"] == ""
    assert not (tmp_path / "demo" / f"{name}.md").exists()


def test_the_three_texts_survive_a_restart_and_do_not_mix(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    for name in NAMES:
        save(client, name, f"Texto de {name}: ñ, «á»\n\n  sangría")
    reopened = TestClient(create_app(tmp_path))
    for name in NAMES:
        expected = f"Texto de {name}: ñ, «á»\n\n  sangría"
        assert reopened.get(path_of(name)).json()["text"] == expected
        assert reopened.get(path_of(name, "otra")).json()["text"] == ""
    script = (tmp_path / "demo" / SCRIPT_FILE).read_text(encoding="utf-8")
    assert script == "## 1 Uno\n"


def test_a_text_can_be_emptied(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    save(client, "cv", "algo")
    save(client, "cv", "")
    assert client.get(path_of("cv")).json()["text"] == ""


def test_an_old_revision_is_a_409_and_does_not_overwrite(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    old = client.get(path_of("cv")).json()["revision"]
    save(client, "cv", "nuevo")
    response = client.put(path_of("cv"), json={"revision": old, "text": "viejo"})
    assert response.status_code == 409
    assert client.get(path_of("cv")).json()["text"] == "nuevo"


@pytest.mark.parametrize("interview", ["nope", "..", "con espacio"])
def test_an_unknown_interview_is_a_404(tmp_path: Path, interview: str) -> None:
    client = make_client(tmp_path)
    url = path_of("cv", interview.replace("..", "%2E%2E"))
    assert client.get(url).status_code == 404
    body = {"revision": "x", "text": "y"}
    assert client.put(url, json=body).status_code == 404


def test_only_the_three_texts_can_be_read_or_written(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    assert client.get(path_of("secreto")).status_code == 422
    body = {"revision": "x", "text": "y"}
    assert client.put(path_of("secreto"), json=body).status_code == 422


@pytest.mark.parametrize(
    ("error", "status"), [(errno.ENOSPC, 507), (errno.EACCES, 500)]
)
def test_a_write_failure_is_reported_and_the_text_is_left_whole(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, error: int, status: int
) -> None:
    client = make_client(tmp_path)
    save(client, "oferta", "intacta")
    revision = client.get(path_of("oferta")).json()["revision"]

    def fail(*_args: object) -> None:
        raise OSError(error, "boom")

    monkeypatch.setattr(script_store.os, "replace", fail)
    body = {"revision": revision, "text": "otra"}
    assert client.put(path_of("oferta"), json=body).status_code == status
    assert client.get(path_of("oferta")).json()["text"] == "intacta"
