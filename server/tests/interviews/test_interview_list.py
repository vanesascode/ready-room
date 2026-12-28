import os
import subprocess
from pathlib import Path

from fastapi.testclient import TestClient

from server.app import create_app
from server.interviews.script_store import SCRIPT_FILE


def make_interview(data_dir: Path, name: str) -> None:
    (data_dir / name).mkdir()
    (data_dir / name / SCRIPT_FILE).write_text("## 1 Uno\n", encoding="utf-8")


def listed(data_dir: Path) -> list[str]:
    response = TestClient(create_app(data_dir)).get("/api/entrevistas")
    assert response.status_code == 200
    return response.json()["interviews"]


def test_lists_the_interviews_in_alphabetical_order(tmp_path: Path) -> None:
    for name in ["softskills", "Zeta", "backend"]:
        make_interview(tmp_path, name)
    assert listed(tmp_path) == ["backend", "softskills", "Zeta"]


def test_a_data_folder_without_interviews_gives_an_empty_list(tmp_path: Path) -> None:
    assert listed(tmp_path) == []


def test_only_lists_folders_that_can_be_opened_and_have_a_script(
    tmp_path: Path,
) -> None:
    make_interview(tmp_path, "backend")
    make_interview(tmp_path, "con espacio")
    (tmp_path / "sin-guion").mkdir()
    (tmp_path / "config.json").write_text("{}", encoding="utf-8")
    assert listed(tmp_path) == ["backend"]


def test_does_not_list_a_folder_that_leads_outside_the_data_folder(
    tmp_path: Path,
) -> None:
    data = tmp_path / "data"
    data.mkdir()
    make_interview(tmp_path, "outside")
    link = data / "enlace"
    if os.name == "nt":
        subprocess.run(
            ["cmd", "/c", "mklink", "/J", str(link), str(tmp_path / "outside")],
            check=True,
            capture_output=True,
        )
    else:
        link.symlink_to(tmp_path / "outside", target_is_directory=True)
    assert listed(data) == []


def test_a_renamed_folder_shows_up_without_restarting(tmp_path: Path) -> None:
    make_interview(tmp_path, "demo")
    client = TestClient(create_app(tmp_path))
    (tmp_path / "demo").rename(tmp_path / "backend")
    assert client.get("/api/entrevistas").json() == {"interviews": ["backend"]}
