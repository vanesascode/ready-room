import { expect, test } from "vitest";

import { pieceBodies, searchPieces } from "./search";
import type { Piece } from "../api/script";

const markdown = [
  "## 1 Introducción",
  "Soy ingeniera de software.",
  "",
  "## 2 Kafka en producción",
  "Migré el sistema de colas. Ver [la pieza 3](#3) y ==Kafka==.",
  "",
  "## 3 Liderazgo",
  "```",
  "## 9 Esto no es una pieza",
  "```",
  "Dirigí un equipo de cinco personas.",
].join("\n");

const pieces: Piece[] = [
  { id: "1", title: "Introducción" },
  { id: "2", title: "Kafka en producción" },
  { id: "3", title: "Liderazgo" },
];

const ids = (found: Piece[]) => found.map((piece) => piece.id);

test("splits the text of each piece and ignores headings inside code blocks", () => {
  const bodies = pieceBodies(markdown);
  expect(bodies).toHaveLength(3);
  expect(bodies[2]).toContain("9 Esto no es una pieza");
  expect(bodies[2]).toContain("Dirigí un equipo");
  expect(bodies[0]).not.toContain("Kafka");
});

test("text before the first piece belongs to no piece", () => {
  expect(pieceBodies("Prefacio\n\n## 4 Uno\nTexto")).toEqual(["Texto"]);
  expect(pieceBodies("Solo prefacio")).toEqual([]);
});

test("several matches keep the script order", () => {
  expect(ids(searchPieces(markdown, pieces, "de", "titles+body"))).toEqual([
    "1",
    "2",
    "3",
  ]);
});

test("a single match", () => {
  expect(ids(searchPieces(markdown, pieces, "lideraz", "titles"))).toEqual([
    "3",
  ]);
});

test("ignores case and accents in both directions", () => {
  expect(
    ids(searchPieces(markdown, pieces, "INGENIERIA", "titles+body")),
  ).toEqual([]);
  expect(ids(searchPieces(markdown, pieces, "INTRODUCCION", "titles"))).toEqual(
    ["1"],
  );
  expect(
    ids(searchPieces(markdown, pieces, "ingeniera", "titles+body")),
  ).toEqual(["1"]);
  expect(ids(searchPieces(markdown, pieces, "migre", "titles+body"))).toEqual([
    "2",
  ]);
});

test("no matches returns an empty list", () => {
  expect(searchPieces(markdown, pieces, "zzz", "titles+body")).toEqual([]);
});

test("an empty or blank query returns every piece", () => {
  expect(searchPieces(markdown, pieces, "", "titles")).toEqual(pieces);
  expect(searchPieces(markdown, pieces, "   ", "titles+body")).toEqual(pieces);
});

test("spaces and tabs around the query are ignored", () => {
  const expected = ids(searchPieces(markdown, pieces, "colas", "titles+body"));
  expect(expected).toEqual(["2"]);
  for (const query of ["  colas", "colas  ", "\t colas", "\u00a0colas"]) {
    expect(ids(searchPieces(markdown, pieces, query, "titles+body"))).toEqual(
      expected,
    );
  }
});

test("repeated spaces between words count as one", () => {
  expect(
    ids(searchPieces(markdown, pieces, "la  pieza   3", "titles+body")),
  ).toEqual(ids(searchPieces(markdown, pieces, "la pieza 3", "titles+body")));
  expect(
    ids(searchPieces(markdown, pieces, "  la  pieza   3 ", "titles+body")),
  ).not.toEqual([]);
});

test("a word only in the body matches with titles+body and not with titles", () => {
  expect(ids(searchPieces(markdown, pieces, "colas", "titles+body"))).toEqual([
    "2",
  ]);
  expect(searchPieces(markdown, pieces, "colas", "titles")).toEqual([]);
});

test("link targets and highlight marks are not searchable text", () => {
  expect(searchPieces(markdown, pieces, "(#3)", "titles+body")).toEqual([]);
  expect(searchPieces(markdown, pieces, "=", "titles+body")).toEqual([]);
  expect(
    ids(searchPieces(markdown, pieces, "la pieza 3", "titles+body")),
  ).toEqual(["2"]);
});

test("a script of about 160 KB is searched well under 200 ms", () => {
  const many: Piece[] = [];
  const parts: string[] = [];
  for (let index = 1; index <= 160; index++) {
    many.push({ id: String(index), title: `Pieza número ${index}` });
    parts.push(`## ${index} Pieza número ${index}`);
    parts.push("Lorem ipsum dolor sit amet. ".repeat(36));
  }
  parts.push("palabra-final");
  const big = parts.join("\n");
  expect(big.length).toBeGreaterThan(150_000);
  const times: number[] = [];
  let found: Piece[] = [];
  for (let run = 0; run < 5; run++) {
    const started = performance.now();
    found = searchPieces(big, many, "palabra-final", "titles+body");
    times.push(performance.now() - started);
  }
  expect(Math.min(...times)).toBeLessThan(200);
  expect(ids(found)).toEqual(["160"]);
});

test("pieces with a repeated id are searched one by one", () => {
  const twice: Piece[] = [
    { id: "1", title: "Uno" },
    { id: "1", title: "Uno bis" },
  ];
  const text = "## 1 Uno\nalfa\n\n## 1 Uno bis\nbeta\n";
  expect(searchPieces(text, twice, "beta", "titles+body")).toEqual([twice[1]]);
  expect(searchPieces(text, twice, "uno", "titles")).toEqual(twice);
});

test("a line separator inside a line does not start a new piece", () => {
  const text = "## 1 A\nfoo\u2028## 2 B\nbar\n";
  expect(pieceBodies(text)).toEqual(["foo ## 2 B bar"]);
  const heading = "## 1 A\u2028B\nbar\n";
  expect(pieceBodies(heading)).toEqual(["bar"]);
});

const edge: Piece[] = [{ id: "1", title: "Pieza" }];
const found = (text: string, query: string) =>
  searchPieces(`## 1 Pieza\n${text}\n`, edge, query, "titles+body").length;

test("formatting marks in the middle of a phrase do not hide it", () => {
  expect(found("sistema de **colas** y servicios", "sistema de colas")).toBe(1);
  expect(found("sistema de *colas* y _servicios_", "colas y servicios")).toBe(
    1,
  );
  expect(found("el ==resaltado== sigue", "el resaltado sigue")).toBe(1);
  expect(found("usa `kafka` aquí", "usa kafka aqui")).toBe(1);
});

test("characters escaped when saving are searched as typed", () => {
  expect(found("Sr\\. García dijo que no", "Sr. García")).toBe(1);
  expect(found("\\- spec first", "- spec first")).toBe(1);
  expect(found("1\\. uno", "1. uno")).toBe(1);
  expect(found("R&amp;D y a &lt; b", "R&D y a < b")).toBe(1);
  expect(
    found(
      'una <mark data-color="pink">frase</mark> <u>de</u> color',
      "una frase de color",
    ),
  ).toBe(1);
});

test("a phrase split over two lines is found as one phrase", () => {
  expect(found("el servicio de\nmensajería\n\ny más", "de mensajeria")).toBe(1);
});

test("list, quote and heading marks at the start of a line are not text", () => {
  expect(found("- uno\n- dos\n1. tres\n> cita", "uno dos tres cita")).toBe(1);
  expect(found("### Subtítulo\ntexto", "subtitulo texto")).toBe(1);
});

test("the target of a link is not searchable text, the label is", () => {
  expect(found("ver [docs](https://kafka.apache.org)", "apache")).toBe(0);
  expect(found("ver [docs](https://kafka.apache.org)", "ver docs")).toBe(1);
  expect(found("ver [la dos](#2)", "la dos")).toBe(1);
  expect(found("![diagrama](https://x.test/a.png)", "diagrama")).toBe(1);
  expect(found("![diagrama](https://x.test/a.png)", "x.test")).toBe(0);
});

test("underscores inside words are kept", () => {
  expect(found("la variable snake_case_name", "snake_case_name")).toBe(1);
});

test("text before the first piece is offered as «Introducción», first in the list", () => {
  const markdown =
    "Texto suelto.\n\n## 1 Uno\n\ncuerpo uno\n\n## 2 Dos\n\ncuerpo dos\n";
  const pieces = [
    { id: "1", title: "Uno" },
    { id: "2", title: "Dos" },
  ];
  expect(searchPieces(markdown, pieces, "", "titles+body")).toEqual([
    { id: "inicio", title: "Introducción" },
    ...pieces,
  ]);
  expect(
    searchPieces(markdown, pieces, "suelto", "titles+body").map((p) => p.id),
  ).toEqual(["inicio"]);
  expect(searchPieces(markdown, pieces, "suelto", "titles")).toEqual([]);
  expect(
    searchPieces(markdown, pieces, "cuerpo dos", "titles+body").map(
      (p) => p.id,
    ),
  ).toEqual(["2"]);
});

test("a script with no text before the first piece has no «Introducción»", () => {
  const pieces = [{ id: "1", title: "Uno" }];
  expect(searchPieces("\n## 1 Uno\n\ntexto\n", pieces, "", "titles")).toEqual(
    pieces,
  );
});
