import pytest

from server.ai.privacy_filter import (
    Finding,
    NoSensitiveTerms,
    Place,
    SensitiveTermsFound,
    Source,
    ensure_nothing_sensitive,
    find_sensitive_terms,
)
from server.interviews.script_store import Piece

SCRIPT = """Intro con Orión

## 7 Decisión de la caché

Usamos **Ori**ón.

## 8 Otra

Nada.
"""


def found(term: str, text: str) -> bool:
    return bool(find_sensitive_terms([term], [Source("cv", text)]))


@pytest.mark.parametrize(
    "text",
    [
        "Trabajé en Orión.",
        "ORION",
        "orio\u0301n",
        "**Ori**ón",
        "_Ori_ón",
        "==Ori==ón",
        "<u>Ori</u>ón",
        '<mark data-color="x">Ori</mark>ón',
        "[Ori](#7)ón",
        "[ver](https://orion.example)",
        "O\\rión",
        "Ori\u200bón",
        "Ori&oacute;n",
        "orion_prod",
        "orion-prod",
        "(Orión)",
        "Orión™",
        "Orión¹",
        "¹Orión",
        "𝐎𝐫𝐢ó𝐧",
        "**Ori**ón_prod",
        "**Ori**ón\\_prod",
        "[ver](https://example.com/Ori%C3%B3n)",
    ],
)
def test_the_term_is_found_whatever_its_case_accents_or_format(text: str) -> None:
    assert found("Orión", text)


@pytest.mark.parametrize("text", ["OrionAPI", "miorion", "orion2", "semana", ""])
def test_a_term_inside_another_word_is_not_found(text: str) -> None:
    assert not found("Orión", text)
    assert not found("ana", text)


@pytest.mark.parametrize(
    ("term", "text"),
    [
        ("Banco Azul", "el banco\n  azul"),
        ("Banco Azul", "**Banco** Azul"),
        ("mi_sistema", "mi\\_sistema"),
        ("mi_sistema", "`mi_sistema`"),
        ("mi_sistema", "mi\\_sistema\\_prod"),
        ("mi_sistema", "**mi\\_sis**tema"),
        ("Banco Azul", "Banco<br>Azul"),
        ("Banco Azul", "> Banco\n> Azul"),
        ("Banco Azul", "banco-azul"),
        ("banco_azul", "Banco Azul"),
        ("banco-azul", "banco\\_azul"),
        ("BANCO_AZUL_", "banco_azul_"),
        ("Banco Azul", "banco\\_azul\\_prod"),
        ("Banco Azul", "https://example.com/banco%20azul"),
        ("C++", "sé C++ y más"),
        ("Pérez&Co", "Pérez&amp;Co"),
        ("**", "a ** b"),
        ("@acme.com", "ana@acme.com"),
        (".acme.com", "intranet.acme.com"),
        ("orion.prod", "orion-prod"),
    ],
)
def test_terms_with_spaces_or_signs_are_found(term: str, text: str) -> None:
    assert found(term, text)


@pytest.mark.parametrize("text", ["bancoazul", "banco, azul", "banco muy azul"])
def test_a_term_of_two_words_needs_them_together(text: str) -> None:
    assert not found("Banco Azul", text)


def test_it_says_which_piece_or_text_has_each_term() -> None:
    sources = [
        Source("guion", SCRIPT),
        Source("cv", "Orión"),
        Source("oferta", "nada"),
        Source("contexto", "Azul"),
    ]
    assert find_sensitive_terms(["Orión", "Azul", "Verde", "Orión"], sources) == [
        Finding(
            "Orión",
            [
                Place("guion", None),
                Place("guion", Piece("7", "Decisión de la caché")),
                Place("cv", None),
            ],
        ),
        Finding("Azul", [Place("contexto", None)]),
    ]


def test_a_term_in_a_title_belongs_to_its_piece() -> None:
    findings = find_sensitive_terms(["Orión"], [Source("guion", "## 3 Orión\n")])
    assert findings == [Finding("Orión", [Place("guion", Piece("3", "Orión"))])]


def test_an_empty_list_of_terms_stops_the_sending() -> None:
    with pytest.raises(NoSensitiveTerms):
        ensure_nothing_sensitive([], [Source("cv", "texto")], confirmed=[])


def test_a_clean_text_passes() -> None:
    ensure_nothing_sensitive(["Orión"], [Source("cv", "texto")], confirmed=[])


def test_a_confirmation_is_only_valid_for_the_terms_already_seen() -> None:
    terms = ["Orión", "Azul"]
    ensure_nothing_sensitive(terms, [Source("cv", "Orión")], confirmed=["Orión"])
    with pytest.raises(SensitiveTermsFound) as error:
        ensure_nothing_sensitive(
            terms, [Source("cv", "Orión y Azul")], confirmed=["Orión"]
        )
    assert [finding.term for finding in error.value.findings] == terms
    assert "Azul" not in str(error.value)


@pytest.mark.parametrize(
    "link",
    [
        "(https://example.com/a_(b))",
        "(https://example.com/a_(b_(c)))",
        "(https://example.com/a_(b_(c_(d))))",
        "(https://example.com/" + "(" * 20 + "a" + ")" * 21,
        "%28%237%29",
        "%28https://example.com/a_(b)%29",
        "(https://example.com/a\\)b)",
        "(https://example.com/a%29b)",
        "(<https://example.com/a)b>)",
        '(#7 "a) b")',
        "(#7 'a) b')",
        "(not a link target)",
    ],
)
def test_a_term_split_by_a_link_is_found_whatever_its_target(link: str) -> None:
    assert found("Orión", f"[Ori]{link}ón")


def test_text_next_to_a_link_is_not_lost() -> None:
    assert found("Orión", "([ver](https://example.com/a_(b))) Orión (fin)")
