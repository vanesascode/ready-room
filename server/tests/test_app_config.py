import json
from pathlib import Path

import pytest

from server.app import create_app
from server.app_config import CONFIG_FILE, AppConfig, load_app_config
from server.config import ConfigError, Settings
from server.main import main

SECRET = "ProyectoSecreto"


def write(data_dir: Path, content: str) -> Path:
    path = data_dir / CONFIG_FILE
    path.write_text(content, encoding="utf-8")
    return path


def test_the_first_start_creates_the_file_with_the_initial_values(
    tmp_path: Path,
) -> None:
    create_app(tmp_path)
    assert json.loads((tmp_path / CONFIG_FILE).read_text(encoding="utf-8")) == {
        "sensitive_terms": [],
        "ai_enabled": True,
        "cost_warning_eur": 5,
        "cost_limit_eur": 10,
    }


def test_an_existing_file_is_used_and_never_rewritten(tmp_path: Path) -> None:
    content = (
        '{"sensitive_terms":["Ñandú"],"ai_enabled":false,"cost_warning_eur":2.5,'
        '\n"cost_limit_eur":4}'
    )
    path = write(tmp_path, content)
    before = path.read_bytes()
    app = create_app(tmp_path)
    assert path.read_bytes() == before
    assert app.state.config == AppConfig(
        sensitive_terms=["Ñandú"],
        ai_enabled=False,
        cost_warning_eur=2.5,
        cost_limit_eur=4,
    )


def test_a_file_saved_with_a_byte_order_mark_is_read(tmp_path: Path) -> None:
    (tmp_path / CONFIG_FILE).write_bytes(b'\xef\xbb\xbf{"ai_enabled": false}')
    assert load_app_config(tmp_path).ai_enabled is False


@pytest.mark.parametrize(
    ("content", "hint"),
    [
        (f'{{"sensitive_terms": ["{SECRET}" "x"]}}', "line 1"),
        (f'{{"sensitive_terms": "{SECRET}"}}', "sensitive_terms"),
        (f'{{"sensitive_terms": ["{SECRET}", 7]}}', "sensitive_terms (item 2)"),
        (f'{{"sensitive_terms": ["{SECRET}", " "]}}', "item 2): the text is blank"),
        (f'{{"sensitive_term": ["{SECRET}"]}}', "unknown setting"),
        (f'{{"{SECRET}": true}}', "unknown setting"),
        ('{"ai_enabled": "false"}', "ai_enabled"),
        ('{"cost_limit_eur": "10"}', "cost_limit_eur"),
        ('{"cost_warning_eur": -1}', "cost_warning_eur"),
        ('{"cost_limit_eur": NaN}', "cost_limit_eur"),
        ('{"cost_warning_eur": 20}', "greater than cost_limit_eur"),
        (f'["{SECRET}"]', "not valid"),
        ("", "line 1"),
        (
            f'{{"sensitive_terms": ["{SECRET}"], "sensitive_terms": []}}',
            "a setting is repeated",
        ),
    ],
)
def test_a_wrong_file_stops_the_start_says_what_fails_and_hides_the_terms(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    content: str,
    hint: str,
) -> None:
    path = write(tmp_path, content)
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    with pytest.raises(SystemExit) as exit_info:
        main()
    assert exit_info.value.code == 1
    message = capsys.readouterr().err
    assert CONFIG_FILE in message
    assert hint in message
    assert SECRET not in message
    assert path.read_text(encoding="utf-8") == content


def test_a_file_that_is_not_utf8_or_cannot_be_read_says_so(tmp_path: Path) -> None:
    path = tmp_path / CONFIG_FILE
    path.write_bytes(b'{"sensitive_terms": ["\xe9"]}')
    with pytest.raises(ConfigError, match="UTF-8"):
        load_app_config(tmp_path)
    path.unlink()
    path.mkdir()
    with pytest.raises(ConfigError, match="could not be read"):
        load_app_config(tmp_path)
