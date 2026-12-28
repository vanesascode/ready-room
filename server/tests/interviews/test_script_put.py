import errno
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server.app import create_app
from server.interviews import script_store
from server.interviews.script_store import SCRIPT_FILE

PATH = "/api/entrevistas/demo/guion"


def make_client(data_dir: Path, markdown: str = "## 1 Uno\n") -> TestClient:
    folder = data_dir / "demo"
    folder.mkdir()
    (folder / SCRIPT_FILE).write_text(markdown, encoding="utf-8")
    return TestClient(create_app(data_dir))


def test_get_returns_the_revision(tmp_path: Path) -> None:
    body = make_client(tmp_path).get(PATH).json()
    assert len(body["revision"]) == 64


def test_saving_returns_the_new_revision_and_the_time(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    revision = client.get(PATH).json()["revision"]
    response = client.put(
        PATH, json={"revision": revision, "markdown": "## 1 Uno\n\nA"}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["revision"] != revision
    assert body["guardadoEn"].endswith("Z")
    assert body["pieces"] == [{"id": "1", "title": "Uno"}]
    assert client.get(PATH).json()["revision"] == body["revision"]


def test_what_was_saved_is_still_there_after_the_app_is_created_again(
    tmp_path: Path,
) -> None:
    client = make_client(tmp_path)
    revision = client.get(PATH).json()["revision"]
    client.put(PATH, json={"revision": revision, "markdown": "## 1 Uno\n\nGuardado"})
    reopened = TestClient(create_app(tmp_path)).get(PATH).json()
    assert reopened["markdown"] == "## 1 Uno\n\nGuardado\n"
    assert reopened["pieces"] == [{"id": "1", "title": "Uno"}]


def test_an_old_revision_is_a_409_and_does_not_overwrite(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    old = client.get(PATH).json()["revision"]
    client.put(PATH, json={"revision": old, "markdown": "## 1 Uno\n\nB"})
    response = client.put(PATH, json={"revision": old, "markdown": "## 1 Uno\n\nA"})
    assert response.status_code == 409
    assert (tmp_path / "demo" / SCRIPT_FILE).read_text(encoding="utf-8") == (
        "## 1 Uno\n\nB\n"
    )


def test_an_unknown_interview_is_a_404(tmp_path: Path) -> None:
    response = TestClient(create_app(tmp_path)).put(
        PATH, json={"revision": "x", "markdown": "y"}
    )
    assert response.status_code == 404


@pytest.mark.parametrize("body", [{}, {"revision": "x"}, {"markdown": "y"}])
def test_a_body_with_missing_fields_is_a_422(
    tmp_path: Path, body: dict[str, str]
) -> None:
    assert make_client(tmp_path).put(PATH, json=body).status_code == 422


def test_text_that_cannot_be_stored_is_a_422(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    revision = client.get(PATH).json()["revision"]
    body = f'{{"revision": "{revision}", "markdown": "\\ud800"}}'.encode()
    response = client.put(
        PATH, content=body, headers={"content-type": "application/json"}
    )
    assert response.status_code == 422


@pytest.mark.parametrize(
    ("error", "status"), [(errno.ENOSPC, 507), (errno.EACCES, 500)]
)
def test_a_write_failure_is_reported_and_the_script_is_left_whole(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, error: int, status: int
) -> None:
    client = make_client(tmp_path, "## 1 Uno\n\nintacto\n")
    revision = client.get(PATH).json()["revision"]

    def fail(*_args: object) -> None:
        raise OSError(error, "boom")

    monkeypatch.setattr(script_store.os, "replace", fail)
    response = client.put(PATH, json={"revision": revision, "markdown": "otro"})
    assert response.status_code == status
    assert (tmp_path / "demo" / SCRIPT_FILE).read_text(encoding="utf-8") == (
        "## 1 Uno\n\nintacto\n"
    )


def test_repeating_a_put_that_already_went_through_answers_ok(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    old = client.get(PATH).json()["revision"]
    body = {"revision": old, "markdown": "## 1 Uno\n\nB"}
    first = client.put(PATH, json=body)
    again = client.put(PATH, json=body)
    assert again.status_code == 200
    assert again.json()["revision"] == first.json()["revision"]


def test_the_backup_flag_forces_a_dated_copy_of_the_previous_text(
    tmp_path: Path,
) -> None:
    client = make_client(tmp_path)
    revision = client.get(PATH).json()["revision"]
    first = client.put(
        PATH, json={"revision": revision, "markdown": "## 1 Uno\n\nA"}
    ).json()
    client.put(
        PATH,
        json={"revision": first["revision"], "markdown": "## 1 Uno\n", "backup": True},
    )
    copies = sorted((tmp_path / "demo" / "backups").iterdir())
    assert b"## 1 Uno\n\nA\n" in [copy.read_bytes() for copy in copies]
