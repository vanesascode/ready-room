import os
import subprocess
from pathlib import Path

import pytest

from server.script_store import (
    SCRIPT_FILE,
    UNTITLED,
    InterviewNotFound,
    Piece,
    ScriptUnreadable,
    derive_pieces,
    read_script,
)

FIXTURE = Path(__file__).parent / "fixtures" / "guion-ejemplo.md"


def make_interview(data_dir: Path, name: str, markdown: str | None) -> None:
    folder = data_dir / name
    folder.mkdir()
    if markdown is not None:
        (folder / SCRIPT_FILE).write_text(markdown, encoding="utf-8")


def test_derives_the_pieces_of_the_example_script() -> None:
    pieces = derive_pieces(FIXTURE.read_text(encoding="utf-8"))
    assert len(pieces) == 18
    assert pieces[0] == Piece("A1", "Quién soy")
    assert [piece.id for piece in pieces[:4]] == ["A1", "A2", "A3", "B1"]


def test_empty_script_has_no_pieces() -> None:
    assert derive_pieces("") == []
    assert derive_pieces("\n\n") == []


def test_no_piece_is_assumed_to_exist() -> None:
    pieces = derive_pieces("## B7 Métricas\n\ntexto\n\n## B8 Costes\n")
    assert [piece.id for piece in pieces] == ["B7", "B8"]


def test_heading_without_title_is_untitled() -> None:
    assert derive_pieces("## B4\n\ntexto\n") == [Piece("B4", UNTITLED)]
    assert derive_pieces("## B4   \n") == [Piece("B4", UNTITLED)]


def test_headings_that_are_not_pieces_are_ignored() -> None:
    markdown = "# Título\n\n## Sin ID\n\n### B4 Nivel tres\n\n## B45x Pegado\n\n## b4 minúscula\n"
    assert derive_pieces(markdown) == []


def test_heading_inside_a_code_block_is_not_a_piece() -> None:
    markdown = (
        "## A1 Real\n\n```\n## B9 Falsa\n```\n\n~~~\n## B8 Falsa\n~~~\n\n## A2 Otra\n"
    )
    assert [piece.id for piece in derive_pieces(markdown)] == ["A1", "A2"]


def test_reads_the_script_of_an_interview(tmp_path: Path) -> None:
    markdown = FIXTURE.read_text(encoding="utf-8")
    make_interview(tmp_path, "ejemplo", markdown)
    script = read_script(tmp_path, "ejemplo")
    assert script.markdown == markdown
    assert len(script.pieces) == 18


def test_missing_script_file_is_an_empty_script(tmp_path: Path) -> None:
    make_interview(tmp_path, "vacia", None)
    script = read_script(tmp_path, "vacia")
    assert script.markdown == ""
    assert script.pieces == []


def test_script_with_a_byte_order_mark_still_has_its_first_piece(
    tmp_path: Path,
) -> None:
    folder = tmp_path / "bom"
    folder.mkdir()
    (folder / SCRIPT_FILE).write_bytes(b"\xef\xbb\xbf## A1 Intro\n")
    assert read_script(tmp_path, "bom").pieces == [Piece("A1", "Intro")]


def test_unknown_interview_is_not_found(tmp_path: Path) -> None:
    with pytest.raises(InterviewNotFound):
        read_script(tmp_path, "nope")


@pytest.mark.parametrize(
    "interview_id",
    ["..", "../ejemplo", "a/b", "a\\b", ".oculta", "", "ejemplo\n", "con espacio"],
)
def test_ids_that_could_leave_the_data_folder_are_not_found(
    tmp_path: Path, interview_id: str
) -> None:
    make_interview(tmp_path, "ejemplo", "## A1 Intro\n")
    with pytest.raises(InterviewNotFound):
        read_script(tmp_path / "ejemplo", interview_id)
    with pytest.raises(InterviewNotFound):
        read_script(tmp_path, interview_id)


def link_folder(link: Path, target: Path) -> None:
    if os.name == "nt":
        subprocess.run(
            ["cmd", "/c", "mklink", "/J", str(link), str(target)],
            check=True,
            capture_output=True,
        )
    else:
        link.symlink_to(target, target_is_directory=True)


def test_a_one_line_code_fence_does_not_hide_the_next_pieces() -> None:
    markdown = "## A1 a\n```py```\n## A2 b\n## A3 c\n"
    assert [piece.id for piece in derive_pieces(markdown)] == ["A1", "A2", "A3"]


def test_a_code_block_closes_only_with_a_matching_fence() -> None:
    markdown = "## A1 a\n````\n```\n## B9 falsa\n````\n## A2 b\n"
    assert [piece.id for piece in derive_pieces(markdown)] == ["A1", "A2"]
    markdown = "## A1 a\n~~~\n```\n## B9 falsa\n~~~\n## A2 b\n"
    assert [piece.id for piece in derive_pieces(markdown)] == ["A1", "A2"]


def test_an_interview_folder_that_leads_outside_the_data_folder_is_not_found(
    tmp_path: Path,
) -> None:
    data = tmp_path / "data"
    outside = tmp_path / "outside"
    data.mkdir()
    outside.mkdir()
    (outside / SCRIPT_FILE).write_text("## Z9 Secreto\n", encoding="utf-8")
    link_folder(data / "enlace", outside)
    with pytest.raises(InterviewNotFound):
        read_script(data, "enlace")


def test_a_script_file_that_leads_outside_the_data_folder_is_not_found(
    tmp_path: Path,
) -> None:
    data = tmp_path / "data"
    data.mkdir()
    (data / "ejemplo").mkdir()
    secret = tmp_path / "secret.md"
    secret.write_text("## Z9 Secreto\n", encoding="utf-8")
    try:
        (data / "ejemplo" / SCRIPT_FILE).symlink_to(secret)
    except OSError:
        pytest.skip("this system does not allow creating file links")
    with pytest.raises(InterviewNotFound):
        read_script(data, "ejemplo")


def test_a_script_that_is_not_utf8_says_so(tmp_path: Path) -> None:
    folder = tmp_path / "latin"
    folder.mkdir()
    (folder / SCRIPT_FILE).write_bytes(b"## A1 \xe9\n")
    with pytest.raises(ScriptUnreadable, match="UTF-8"):
        read_script(tmp_path, "latin")


def test_a_script_path_that_is_a_folder_says_so(tmp_path: Path) -> None:
    folder = tmp_path / "raro"
    folder.mkdir()
    (folder / SCRIPT_FILE).mkdir()
    with pytest.raises(ScriptUnreadable, match="not a file"):
        read_script(tmp_path, "raro")


def test_piece_ids_use_ascii_digits_only() -> None:
    assert derive_pieces("## B٤ x\n") == []


@pytest.mark.parametrize(
    ("heading", "title"),
    [
        ("## A1 Título ##", "Título"),
        ("## A1 Título ###   ", "Título"),
        ("## A1 C#", "C#"),
        ("## A1 ##", UNTITLED),
        ("## A1 Un # en medio", "Un # en medio"),
    ],
)
def test_the_closing_hashes_of_a_heading_are_not_part_of_its_title(
    heading: str, title: str
) -> None:
    assert derive_pieces(heading + "\n") == [Piece("A1", title)]
