import { expect, test } from "vitest";

import { pieceBodies, searchPieces } from "../search";
import type { Piece } from "../script";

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
  expect(bodies[2]).toContain("## 9 Esto no es una pieza");
  expect(bodies[2]).toContain("Dirigí un equipo");
  expect(bodies[0]).not.toContain("Kafka");
});

test("text before the first piece belongs to no piece", () => {
  expect(pieceBodies("Prefacio\n\n## 4 Uno\nTexto")).toEqual(["Texto\n"]);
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

test("a word only in the body matches with titles+body and not with titles", () => {
  expect(ids(searchPieces(markdown, pieces, "colas", "titles+body"))).toEqual([
    "2",
  ]);
  expect(searchPieces(markdown, pieces, "colas", "titles")).toEqual([]);
});

test("link targets and highlight marks are not searchable text", () => {
  expect(searchPieces(markdown, pieces, "(#3)", "titles+body")).toEqual([]);
  expect(searchPieces(markdown, pieces, "==", "titles+body")).toEqual(pieces);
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
  const started = performance.now();
  const found = searchPieces(big, many, "palabra-final", "titles+body");
  expect(performance.now() - started).toBeLessThan(200);
  expect(ids(found)).toEqual(["160"]);
});
