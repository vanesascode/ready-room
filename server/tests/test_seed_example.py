from pathlib import Path

import pytest

from server.config import Settings
from server.interviews.script_store import SCRIPT_FILE, read_script
from server.seed_example import EXAMPLE_ID, EXAMPLE_SCRIPT, main, seed_example


@pytest.fixture(autouse=True)
def clean_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATA_DIR", raising=False)
    monkeypatch.setitem(Settings.model_config, "env_file", None)


def test_creates_the_example_interview_with_its_script(tmp_path: Path) -> None:
    target = seed_example(tmp_path)
    assert target == tmp_path / EXAMPLE_ID / SCRIPT_FILE
    assert target.read_bytes() == EXAMPLE_SCRIPT.read_bytes()
    assert len(read_script(tmp_path, EXAMPLE_ID).pieces) == 18


def test_never_overwrites_an_existing_script(tmp_path: Path) -> None:
    folder = tmp_path / EXAMPLE_ID
    folder.mkdir()
    (folder / SCRIPT_FILE).write_text("## 1 Mío\n", encoding="utf-8")
    with pytest.raises(FileExistsError):
        seed_example(tmp_path)
    assert (folder / SCRIPT_FILE).read_text(encoding="utf-8") == "## 1 Mío\n"


def test_does_not_touch_other_interviews(tmp_path: Path) -> None:
    other = tmp_path / "otra"
    other.mkdir()
    (other / SCRIPT_FILE).write_text("## 1 Mío\n", encoding="utf-8")
    seed_example(tmp_path)
    assert (other / SCRIPT_FILE).read_text(encoding="utf-8") == "## 1 Mío\n"


def test_main_creates_the_script_and_says_where(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    main()
    assert str(tmp_path / EXAMPLE_ID / SCRIPT_FILE) in capsys.readouterr().out


def test_main_refuses_to_overwrite_and_exits_with_error(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    main()
    capsys.readouterr()
    with pytest.raises(SystemExit) as exit_info:
        main()
    assert exit_info.value.code == 1
    assert "left untouched" in capsys.readouterr().err


def test_main_without_data_dir_exits_with_error(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as exit_info:
        main()
    assert exit_info.value.code == 1
    assert "DATA_DIR" in capsys.readouterr().err
