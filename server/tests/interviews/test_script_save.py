import errno
import hashlib
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from pathlib import Path

import pytest

from server.interviews import script_store
from server.interviews.script_store import (
    BACKUP_FOLDER,
    MAX_BACKUPS,
    SCRIPT_FILE,
    DiskFull,
    InterviewNotFound,
    InvalidScriptText,
    RevisionConflict,
    ScriptNotWritable,
    ScriptUnreadable,
    read_script,
    save_script,
)

NOW = datetime(2026, 12, 15, 10, 0, 0)


def make_interview(data_dir: Path, markdown: bytes | None, name: str = "demo") -> Path:
    folder = data_dir / name
    folder.mkdir()
    if markdown is not None:
        (folder / SCRIPT_FILE).write_bytes(markdown)
    return folder


def backups(folder: Path) -> list[str]:
    folder = folder / BACKUP_FOLDER
    return sorted(entry.name for entry in folder.iterdir()) if folder.exists() else []


def save(data_dir: Path, markdown: str, revision: str, at: datetime = NOW):
    return save_script(data_dir, "demo", markdown, revision, now=lambda: at)


def test_saving_writes_the_text_with_a_final_newline(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    saved = save(tmp_path, "## 1 Uno\n\nNuevo", read_script(tmp_path, "demo").revision)
    assert (folder / SCRIPT_FILE).read_bytes() == b"## 1 Uno\n\nNuevo\n"
    assert saved.revision == hashlib.sha256(b"## 1 Uno\n\nNuevo\n").hexdigest()
    assert read_script(tmp_path, "demo").revision == saved.revision


def test_saving_creates_the_script_of_an_interview_that_has_none(
    tmp_path: Path,
) -> None:
    folder = make_interview(tmp_path, None)
    saved = save(tmp_path, "## 1 Uno\n", read_script(tmp_path, "demo").revision)
    assert (folder / SCRIPT_FILE).read_text(encoding="utf-8") == "## 1 Uno\n"
    assert [piece.id for piece in saved.pieces] == ["1"]
    assert backups(folder) == []


def test_a_script_with_windows_line_breaks_can_be_saved(tmp_path: Path) -> None:
    make_interview(tmp_path, b"## 1 Uno\r\ntexto\r\n")
    script = read_script(tmp_path, "demo")
    assert script.markdown == "## 1 Uno\ntexto\n"
    save(tmp_path, "## 1 Uno\ntexto\nmas\n", script.revision)


def test_line_breaks_sent_by_the_client_are_stored_as_unix(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    revision = read_script(tmp_path, "demo").revision
    save(tmp_path, "## 1 Uno\r\ntexto\rmas", revision)
    assert (folder / SCRIPT_FILE).read_bytes() == b"## 1 Uno\ntexto\nmas\n"


def test_copies_continue_when_the_clock_goes_back(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"a\n")
    later = NOW + timedelta(hours=1)
    save(tmp_path, "b\n", read_script(tmp_path, "demo").revision, later)
    save(tmp_path, "c\n", read_script(tmp_path, "demo").revision, NOW)
    assert len(backups(folder)) == 2


def test_a_failure_deleting_old_copies_does_not_block_saving(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    folder = make_interview(tmp_path, b"a\n")
    (folder / BACKUP_FOLDER).mkdir()
    start = NOW - timedelta(days=1)
    for number in range(MAX_BACKUPS):
        stamp = (start + timedelta(minutes=number)).strftime("%Y-%m-%d-%H%M%S")
        (folder / BACKUP_FOLDER / f"guion-{stamp}.md").write_bytes(b"x")

    def refuse(self: Path, missing_ok: bool = False) -> None:
        raise PermissionError(errno.EACCES, "in use")

    monkeypatch.setattr(Path, "unlink", refuse)
    save(tmp_path, "b\n", read_script(tmp_path, "demo").revision)
    assert (folder / SCRIPT_FILE).read_bytes() == b"b\n"


def test_reading_while_saving_never_fails(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"0\n")
    stop = threading.Event()
    errors: list[Exception] = []

    def read_forever() -> None:
        while not stop.is_set():
            try:
                read_script(tmp_path, "demo")
            except (OSError, ScriptUnreadable) as error:
                errors.append(error)

    reader = threading.Thread(target=read_forever)
    reader.start()
    try:
        for number in range(1, 150):
            revision = read_script(tmp_path, "demo").revision
            save(tmp_path, f"{number}\n", revision, NOW + timedelta(hours=number))
    finally:
        stop.set()
        reader.join()
    assert errors == []
    assert (folder / SCRIPT_FILE).read_bytes() == b"149\n"


def test_an_old_revision_is_rejected_and_nothing_is_overwritten(
    tmp_path: Path,
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    old = read_script(tmp_path, "demo").revision
    save(tmp_path, "## 1 Uno\n\nDesde la pestaña B", old)
    with pytest.raises(RevisionConflict):
        save(tmp_path, "## 1 Uno\n\nDesde la pestaña A", old)
    assert (folder / SCRIPT_FILE).read_text(encoding="utf-8") == (
        "## 1 Uno\n\nDesde la pestaña B\n"
    )


def test_a_change_made_by_hand_in_the_file_is_rejected(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    loaded = read_script(tmp_path, "demo").revision
    (folder / SCRIPT_FILE).write_bytes(b"## 1 Uno\n\nEditado en el Bloc de notas\n")
    with pytest.raises(RevisionConflict):
        save(tmp_path, "## 1 Uno\n\nDesde la app", loaded)
    assert b"Bloc de notas" in (folder / SCRIPT_FILE).read_bytes()


def test_saving_the_same_content_twice_changes_nothing(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    first = save(tmp_path, "## 1 Uno\n\nA", read_script(tmp_path, "demo").revision)
    again = save(tmp_path, "## 1 Uno\n\nA", first.revision)
    assert again.revision == first.revision
    assert len(backups(folder)) == 1


def test_the_first_overwrite_keeps_a_dated_copy_of_the_previous_script(
    tmp_path: Path,
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    save(tmp_path, "## 1 Uno\n\nA", read_script(tmp_path, "demo").revision)
    assert backups(folder) == ["guion-2026-12-15-100000.md"]
    assert (folder / BACKUP_FOLDER / "guion-2026-12-15-100000.md").read_bytes() == (
        b"## 1 Uno\n"
    )


def test_a_copy_is_made_at_most_every_five_minutes(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    revision = read_script(tmp_path, "demo").revision
    texts = ["A", "B", "C", "D"]
    moments = [NOW, NOW + timedelta(minutes=2), NOW + timedelta(minutes=5)]
    for text, moment in zip(texts, moments + [NOW + timedelta(minutes=6)]):
        revision = save(tmp_path, f"## 1 Uno\n\n{text}", revision, moment).revision
    assert backups(folder) == [
        "guion-2026-12-15-100000.md",
        "guion-2026-12-15-100500.md",
    ]


def test_only_the_newest_200_copies_are_kept_and_other_files_are_not_touched(
    tmp_path: Path,
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    folder_backups = folder / BACKUP_FOLDER
    folder_backups.mkdir()
    start = datetime(2020, 1, 1)
    for number in range(MAX_BACKUPS):
        stamp = (start + timedelta(minutes=10 * number)).strftime("%Y-%m-%d-%H%M%S")
        (folder_backups / f"guion-{stamp}.md").write_bytes(b"old")
    foreigns = [
        "notas.txt",
        "guion-2020-01-01.md",
        "guion-x.md",
        "guion-2020-01-01-999999.md",
    ]
    for foreign in foreigns:
        (folder_backups / foreign).write_bytes(b"mine")
    save(tmp_path, "## 1 Uno\n\nA", read_script(tmp_path, "demo").revision)
    names = backups(folder)
    dated = [name for name in names if name not in foreigns]
    assert len(dated) == MAX_BACKUPS
    assert "guion-2020-01-01-000000.md" not in dated
    assert "guion-2026-12-15-100000.md" in dated
    assert set(foreigns) <= set(names)
    assert (folder / SCRIPT_FILE).read_text(encoding="utf-8") == "## 1 Uno\n\nA\n"


def test_a_full_disk_leaves_the_previous_script_whole_and_a_copy(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n\ntexto importante\n")
    revision = read_script(tmp_path, "demo").revision

    def full_disk(*_args: object) -> None:
        raise OSError(errno.ENOSPC, "No space left on device")

    monkeypatch.setattr(script_store.os, "replace", full_disk)
    with pytest.raises(DiskFull):
        save(tmp_path, "## 1 Uno\n\notro", revision)
    assert (folder / SCRIPT_FILE).read_bytes() == b"## 1 Uno\n\ntexto importante\n"
    assert not [entry for entry in folder.iterdir() if entry.suffix == ".tmp"]
    assert len(backups(folder)) == 1


def test_any_other_write_failure_is_reported_and_leaves_the_script_whole(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")

    def denied(*_args: object) -> None:
        raise PermissionError(errno.EACCES, "Access is denied")

    monkeypatch.setattr(script_store.os, "replace", denied)
    with pytest.raises(ScriptNotWritable):
        save(tmp_path, "## 1 Uno\n\nA", read_script(tmp_path, "demo").revision)
    assert (folder / SCRIPT_FILE).read_bytes() == b"## 1 Uno\n"
    assert not [entry for entry in folder.iterdir() if entry.suffix == ".tmp"]


def test_text_that_cannot_be_encoded_is_rejected(tmp_path: Path) -> None:
    make_interview(tmp_path, b"## 1 Uno\n")
    with pytest.raises(InvalidScriptText):
        save(tmp_path, "\ud800", read_script(tmp_path, "demo").revision)


def test_an_unknown_interview_cannot_be_saved(tmp_path: Path) -> None:
    with pytest.raises(InterviewNotFound):
        save(tmp_path, "x", "anything")


def test_a_script_path_that_is_a_folder_cannot_be_saved(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, None)
    (folder / SCRIPT_FILE).mkdir()
    with pytest.raises(ScriptUnreadable):
        save(tmp_path, "x", "anything")


def test_simultaneous_saves_from_the_same_revision_let_only_one_through(
    tmp_path: Path,
) -> None:
    make_interview(tmp_path, b"## 1 Uno\n")
    revision = read_script(tmp_path, "demo").revision

    def attempt(number: int) -> bool:
        try:
            save(tmp_path, f"## 1 Uno\n\nTexto {number}", revision)
        except RevisionConflict:
            return False
        return True

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(attempt, range(16)))
    assert results.count(True) == 1
    assert os.path.exists(tmp_path / "demo" / SCRIPT_FILE)


def test_a_retry_of_a_save_that_already_went_through_is_not_a_conflict(
    tmp_path: Path,
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    old = read_script(tmp_path, "demo").revision
    first = save(tmp_path, "## 1 Uno\n\nnuevo", old)
    again = save(tmp_path, "## 1 Uno\n\nnuevo", old)
    assert again.revision == first.revision
    assert (folder / SCRIPT_FILE).read_bytes() == b"## 1 Uno\n\nnuevo\n"
    assert len(backups(folder)) == 1


def test_a_forced_backup_is_made_even_within_five_minutes(tmp_path: Path) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    first = save(tmp_path, "## 1 Uno\n\nA", read_script(tmp_path, "demo").revision)
    save_script(
        tmp_path,
        "demo",
        "## 1 Uno\n\nB",
        first.revision,
        now=lambda: NOW + timedelta(minutes=1),
        force_backup=True,
    )
    assert backups(folder) == [
        "guion-2026-12-15-100000.md",
        "guion-2026-12-15-100100.md",
    ]
    assert (folder / BACKUP_FOLDER / "guion-2026-12-15-100100.md").read_bytes() == (
        b"## 1 Uno\n\nA\n"
    )


def test_without_the_flag_a_save_within_five_minutes_makes_no_copy(
    tmp_path: Path,
) -> None:
    folder = make_interview(tmp_path, b"## 1 Uno\n")
    first = save(tmp_path, "## 1 Uno\n\nA", read_script(tmp_path, "demo").revision)
    save(tmp_path, "## 1 Uno\n\nB", first.revision, NOW + timedelta(minutes=1))
    assert backups(folder) == ["guion-2026-12-15-100000.md"]
