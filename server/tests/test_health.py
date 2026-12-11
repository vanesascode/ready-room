from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server.app import create_app
from server.config import ConfigError, Settings, load_data_dir
from server.main import main


@pytest.fixture(autouse=True)
def clean_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATA_DIR", raising=False)
    monkeypatch.setitem(Settings.model_config, "env_file", None)


def use_env_file(monkeypatch: pytest.MonkeyPatch, path: Path) -> None:
    monkeypatch.setitem(Settings.model_config, "env_file", path)


def test_health_returns_ok(tmp_path: Path) -> None:
    client = TestClient(create_app(tmp_path))
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_listens_on_localhost_only(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls: list[dict[str, object]] = []
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    monkeypatch.setattr(
        "server.main.uvicorn.run", lambda app, **kwargs: calls.append(kwargs)
    )
    main()
    assert len(calls) == 1
    assert calls[0]["host"] == "127.0.0.1"


def test_missing_data_dir_fails_and_says_so() -> None:
    with pytest.raises(ConfigError, match="DATA_DIR"):
        load_data_dir()


def test_blank_data_dir_fails(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATA_DIR", "  ")
    with pytest.raises(ConfigError, match="DATA_DIR"):
        load_data_dir()


def test_nonexistent_data_dir_fails(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setenv("DATA_DIR", str(tmp_path / "missing"))
    with pytest.raises(ConfigError, match="does not exist"):
        load_data_dir()


def test_relative_data_dir_fails(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATA_DIR", ".")
    with pytest.raises(ConfigError, match="absolute"):
        load_data_dir()


def test_data_dir_that_is_a_file_fails(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    a_file = tmp_path / "file.txt"
    a_file.write_text("x", encoding="utf-8")
    monkeypatch.setenv("DATA_DIR", str(a_file))
    with pytest.raises(ConfigError, match="not a folder"):
        load_data_dir()


def test_reads_data_dir_from_env_file(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    data = tmp_path / "data"
    data.mkdir()
    env = tmp_path / ".env"
    env.write_text(f"DATA_DIR={data}\n", encoding="utf-8")
    use_env_file(monkeypatch, env)
    assert load_data_dir() == data


def test_env_variable_wins_over_env_file(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    from_file = tmp_path / "from_file"
    from_variable = tmp_path / "from_variable"
    from_file.mkdir()
    from_variable.mkdir()
    env = tmp_path / ".env"
    env.write_text(f"DATA_DIR={from_file}\n", encoding="utf-8")
    use_env_file(monkeypatch, env)
    monkeypatch.setenv("DATA_DIR", str(from_variable))
    assert load_data_dir() == from_variable


def test_main_without_data_dir_exits_with_error(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as exit_info:
        main()
    assert exit_info.value.code == 1
    assert "DATA_DIR" in capsys.readouterr().err
