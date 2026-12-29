from datetime import UTC, datetime
from pathlib import Path

import pytest

from server.events import measure
from server.events.event_log import EVENTS_FILE, append_event

NOW = datetime(2027, 1, 4, 12, 0, tzinfo=UTC)


def show(data_dir: Path, question: int, simulation: str = "a") -> None:
    details = {"interview": "demo", "simulation": simulation, "question": question}
    append_event(data_dir, "question_shown", details, NOW)


def find(data_dir: Path, question: int, ms: int, simulation: str = "a") -> None:
    details = {
        "interview": "demo",
        "simulation": simulation,
        "question": question,
        "elapsed_ms": ms,
    }
    append_event(data_dir, "found_marked", details, NOW)


def run(
    data_dir: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> str:
    monkeypatch.setenv("DATA_DIR", str(data_dir))
    measure.main()
    return capsys.readouterr().out


def test_average_maximum_and_slow_questions(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    times = [500, 600, 700, 800, 900, 1000, 1100, 2000, 2001, 2400]
    for question, ms in enumerate(times, start=1):
        show(tmp_path, question)
        append_event(
            tmp_path, "section_opened", {"interview": "demo", "piece": "1"}, NOW
        )
        find(tmp_path, question, ms)
    assert run(tmp_path, monkeypatch, capsys) == (
        "Simulacro del 2027-01-04 · 10 preguntas\n"
        "Media: 1,21 s · Máximo: 2,40 s · Más de 2 s: 2\n"
    )


def test_a_time_over_a_limit_never_looks_like_the_limit(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    for question, ms in enumerate([2001, *[893] * 9], start=1):
        show(tmp_path, question)
        find(tmp_path, question, ms)
    out = run(tmp_path, monkeypatch, capsys)
    assert "Media: 1,01 s · Máximo: 2,01 s · Más de 2 s: 1\n" in out


def test_each_simulation_is_measured_apart_and_an_unfinished_one_says_so(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    show(tmp_path, 1, "a")
    show(tmp_path, 1, "b")
    find(tmp_path, 1, 3000, "b")
    assert run(tmp_path, monkeypatch, capsys) == (
        "Simulacro del 2027-01-04 · a medias: 0 de 10 preguntas\n\n"
        "Simulacro del 2027-01-04 · a medias: 1 de 10 preguntas\n"
        "Media: 3,00 s · Máximo: 3,00 s · Más de 2 s: 1\n"
    )


def test_only_the_first_mark_of_a_question_that_was_shown_counts(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    show(tmp_path, 1)
    show(tmp_path, 1)
    find(tmp_path, 1, 800)
    find(tmp_path, 1, 9000)
    find(tmp_path, 2, 9000)
    find(tmp_path, 1, 9000, "never-shown")
    assert run(tmp_path, monkeypatch, capsys) == (
        "Simulacro del 2027-01-04 · a medias: 1 de 10 preguntas\n"
        "Media: 0,80 s · Máximo: 0,80 s · Más de 2 s: 0\n"
    )


def test_without_simulations_it_says_so(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    out = run(tmp_path, monkeypatch, capsys)
    assert out == "Aún no hay simulacros que medir.\n"


@pytest.mark.parametrize(
    "line",
    ["broken", '{"at": "2027-01-04T12:00:00Z", "event": "question_shown"}'],
)
def test_a_damaged_log_is_reported_instead_of_giving_wrong_figures(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, line: str
) -> None:
    (tmp_path / EVENTS_FILE).write_text(line + "\n", encoding="utf-8")
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    with pytest.raises(SystemExit) as stop:
        measure.main()
    assert stop.value.code == 1
