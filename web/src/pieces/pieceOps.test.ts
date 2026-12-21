import { Editor } from "@tiptap/core";
import { afterEach, expect, test } from "vitest";

import { editorExtensions } from "../editor/editorExtensions";
import {
  addPiece,
  deletePiece,
  listPieces,
  movePiece,
  movePieceBy,
  nextFreeId,
  piecesLinkingTo,
} from "./pieceOps";

const SCRIPT = [
  "## 1 Apertura",
  "",
  "Soy ingeniera. Ver [la tres](#3).",
  "",
  "## 2 Producto",
  "",
  "Texto del producto.",
  "",
  "## 3 Cierre",
  "",
  "Ver [la dos](#2) y [otra vez la dos](#2) y [fuera](https://example.com).",
].join("\n");

const editors: Editor[] = [];

function open(markdown: string): Editor {
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: editorExtensions(),
    content: markdown,
    contentType: "markdown",
  });
  editors.push(editor);
  return editor;
}

afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy());
});

const ids = (editor: Editor) =>
  listPieces(editor.state.doc).map((piece) => piece.id);

const titles = (editor: Editor) =>
  listPieces(editor.state.doc).map((piece) => piece.title);

test("lists the pieces with their number, title and where they start and end", () => {
  const editor = open(SCRIPT);
  const pieces = listPieces(editor.state.doc);
  expect(pieces.map((piece) => [piece.id, piece.title])).toEqual([
    ["1", "Apertura"],
    ["2", "Producto"],
    ["3", "Cierre"],
  ]);
  expect(pieces[0].from).toBe(0);
  expect(pieces[0].to).toBe(pieces[1].from);
  expect(pieces[2].to).toBe(editor.state.doc.content.size);
});

test("a heading without a number, or a heading in a code block, is not a piece", () => {
  const editor = open(
    "## 1 Uno\n\n## Sin número\n\n```\n## 9 En código\n```\n\n## 2 Dos\n",
  );
  expect(ids(editor)).toEqual(["1", "2"]);
});

test("a piece with an empty title is listed with an empty title", () => {
  expect(titles(open("## 5\n\ntexto\n"))).toEqual([""]);
});

test.each([
  [[], "1"],
  [["1", "2", "9"], "10"],
  [["007"], "8"],
  [["3", "1"], "4"],
])("the next free number after %j is %s", (existing, expected) => {
  expect(nextFreeId(existing)).toBe(expected);
});

test("counts the pieces that link to one, not the links", () => {
  const doc = open(SCRIPT).state.doc;
  expect(piecesLinkingTo(doc, "2")).toBe(1);
  expect(piecesLinkingTo(doc, "3")).toBe(1);
  expect(piecesLinkingTo(doc, "1")).toBe(0);
});

test("a link from a piece to itself does not count", () => {
  const doc = open("## 1 Uno\n\nVer [yo](#1).\n\n## 2 Dos\n").state.doc;
  expect(piecesLinkingTo(doc, "1")).toBe(0);
});

test("adds a piece below the given one, with a free number and its title selected", () => {
  const editor = open(SCRIPT);
  const { transaction, id } = addPiece(editor.state, "2", "Nueva pieza");
  editor.view.dispatch(transaction);
  expect(id).toBe("4");
  expect(ids(editor)).toEqual(["1", "2", "4", "3"]);
  expect(titles(editor)).toEqual([
    "Apertura",
    "Producto",
    "Nueva pieza",
    "Cierre",
  ]);
  const { from, to } = editor.state.selection;
  expect(editor.state.doc.textBetween(from, to)).toBe("Nueva pieza");
  expect(editor.getMarkdown()).toContain("## 4 Nueva pieza");
});

test("the new piece goes after the whole body of the one it follows", () => {
  const editor = open(SCRIPT);
  editor.view.dispatch(addPiece(editor.state, "1", "Nueva pieza").transaction);
  const markdown = editor.getMarkdown();
  expect(markdown.indexOf("Ver [la tres]")).toBeLessThan(
    markdown.indexOf("## 4 Nueva pieza"),
  );
  expect(markdown.indexOf("## 4 Nueva pieza")).toBeLessThan(
    markdown.indexOf("## 2 Producto"),
  );
});

test("adds a piece at the end when the given one does not exist or there is none", () => {
  const editor = open(SCRIPT);
  editor.view.dispatch(addPiece(editor.state, "99", "Nueva pieza").transaction);
  expect(ids(editor)).toEqual(["1", "2", "3", "4"]);
  const empty = open("");
  empty.view.dispatch(addPiece(empty.state, null, "Nueva pieza").transaction);
  expect(ids(empty)).toEqual(["1"]);
  expect(empty.getMarkdown().trim()).toBe("## 1 Nueva pieza");
});

test("deletes a piece with its body and says which piece to open next", () => {
  const editor = open(SCRIPT);
  const result = deletePiece(editor.state, "2");
  expect(result?.openId).toBe("3");
  editor.view.dispatch(result!.transaction);
  expect(ids(editor)).toEqual(["1", "3"]);
  expect(editor.getMarkdown()).not.toContain("Texto del producto");
});

test("after deleting the last piece the previous one is opened", () => {
  const editor = open(SCRIPT);
  expect(deletePiece(editor.state, "3")?.openId).toBe("2");
});

test("the only piece, or a piece that does not exist, cannot be deleted", () => {
  expect(deletePiece(open("## 1 Uno\n\ntexto\n").state, "1")).toBeNull();
  expect(deletePiece(open(SCRIPT).state, "99")).toBeNull();
});

test("moves a piece down, before another one", () => {
  const editor = open(SCRIPT);
  editor.view.dispatch(movePiece(editor.state, "1", "3")!);
  expect(ids(editor)).toEqual(["2", "1", "3"]);
});

test("moves a piece up to the first place and down to the last", () => {
  const editor = open(SCRIPT);
  editor.view.dispatch(movePiece(editor.state, "3", "1")!);
  expect(ids(editor)).toEqual(["3", "1", "2"]);
  editor.view.dispatch(movePiece(editor.state, "3", null)!);
  expect(ids(editor)).toEqual(["1", "2", "3"]);
});

test("a moved piece keeps its number, title, body and links", () => {
  const editor = open(SCRIPT);
  const before = editor.getMarkdown();
  editor.view.dispatch(movePiece(editor.state, "3", "1")!);
  const markdown = editor.getMarkdown();
  expect(markdown.startsWith("## 3 Cierre")).toBe(true);
  expect(markdown).toContain(
    "Ver [la dos](#2) y [otra vez la dos](#2) y [fuera](https://example.com).",
  );
  expect(markdown).toContain("Texto del producto.");
  expect(markdown.length).toBe(before.length);
  expect(piecesLinkingTo(editor.state.doc, "2")).toBe(1);
});

test("dropping a piece where it already is changes nothing", () => {
  const editor = open(SCRIPT);
  expect(movePiece(editor.state, "2", "2")).toBeNull();
  expect(movePiece(editor.state, "2", "3")).toBeNull();
  expect(movePiece(editor.state, "3", null)).toBeNull();
  expect(movePiece(editor.state, "1", "1")).toBeNull();
  expect(movePiece(editor.state, "99", "1")).toBeNull();
  expect(movePiece(editor.state, "1", "99")).toBeNull();
});

test("moves a piece one place up or down, and not past the ends", () => {
  const editor = open(SCRIPT);
  editor.view.dispatch(movePieceBy(editor.state, "2", -1)!);
  expect(ids(editor)).toEqual(["2", "1", "3"]);
  editor.view.dispatch(movePieceBy(editor.state, "2", 1)!);
  expect(ids(editor)).toEqual(["1", "2", "3"]);
  editor.view.dispatch(movePieceBy(editor.state, "1", 1)!);
  editor.view.dispatch(movePieceBy(editor.state, "1", 1)!);
  expect(ids(editor)).toEqual(["2", "3", "1"]);
  expect(movePieceBy(editor.state, "1", 1)).toBeNull();
  expect(movePieceBy(editor.state, "2", -1)).toBeNull();
  expect(movePieceBy(editor.state, "99", 1)).toBeNull();
});

test("text before the first piece stays where it is when the first piece moves", () => {
  const editor = open("Notas sueltas.\n\n## 1 Uno\n\na\n\n## 2 Dos\n\nb\n");
  editor.view.dispatch(movePiece(editor.state, "2", "1")!);
  expect(editor.getMarkdown().startsWith("Notas sueltas.")).toBe(true);
  expect(ids(editor)).toEqual(["2", "1"]);
});

function positionOf(editor: Editor, text: string, offset = 0): number {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found === -1 && node.isText && node.text?.includes(text)) {
      found = pos + (node.text.indexOf(text) ?? 0) + offset;
    }
  });
  return found;
}

test("with the cursor at the start of a title, the new piece goes above that piece", () => {
  const editor = open(SCRIPT);
  const cursor = positionOf(editor, "Apertura");
  editor.view.dispatch(
    addPiece(editor.state, "1", "Nueva pieza", cursor).transaction,
  );
  expect(titles(editor)).toEqual([
    "Nueva pieza",
    "Apertura",
    "Producto",
    "Cierre",
  ]);
  expect(ids(editor)).toEqual(["4", "1", "2", "3"]);
  const markdown = editor.getMarkdown();
  expect(markdown.indexOf("## 4 Nueva pieza")).toBeLessThan(
    markdown.indexOf("## 1 Apertura"),
  );
  expect(markdown).toContain("[la tres](#3)");
});

test("with the cursor in the middle of a body, the text below it moves to the new piece", () => {
  const editor = open(
    "## 1 Uno\n\nPrimero.\n\nSegundo.\n\n## 2 Dos\n\nTexto dos.\n",
  );
  const cursor = positionOf(editor, "Primero.", 3);
  editor.view.dispatch(
    addPiece(editor.state, "1", "Nueva pieza", cursor).transaction,
  );
  expect(ids(editor)).toEqual(["1", "3", "2"]);
  const markdown = editor.getMarkdown();
  expect(markdown).toBe(
    "## 1 Uno\n\nPrimero.\n\n## 3 Nueva pieza\n\nSegundo.\n\n## 2 Dos\n\nTexto dos.",
  );
});

test("the cursor decides the piece, even if another one is given as open", () => {
  const editor = open(SCRIPT);
  const cursor = positionOf(editor, "Texto del producto.", 2);
  editor.view.dispatch(
    addPiece(editor.state, "1", "Nueva pieza", cursor).transaction,
  );
  expect(ids(editor)).toEqual(["1", "2", "4", "3"]);
});

test("a cursor in the middle of a title puts the new piece after the whole piece", () => {
  const editor = open(SCRIPT);
  const cursor = positionOf(editor, "Producto", 3);
  editor.view.dispatch(
    addPiece(editor.state, "2", "Nueva pieza", cursor).transaction,
  );
  expect(ids(editor)).toEqual(["1", "2", "4", "3"]);
});

test("with the text before the first piece open, the new piece goes right before the first piece", () => {
  const editor = open("Texto suelto.\n\n## 1 Uno\n\ncuerpo\n");
  editor.view.dispatch(
    addPiece(editor.state, "inicio", "Nueva pieza").transaction,
  );
  expect(editor.getMarkdown()).toBe(
    "Texto suelto.\n\n## 2 Nueva pieza\n\n## 1 Uno\n\ncuerpo",
  );
});

test("with the cursor in the text before the first piece, the text below the cursor goes to the new piece", () => {
  const editor = open("Primero.\n\nSegundo.\n\n## 1 Uno\n\ncuerpo\n");
  const cursor = positionOf(editor, "Primero.", 3);
  editor.view.dispatch(
    addPiece(editor.state, "1", "Nueva pieza", cursor).transaction,
  );
  expect(editor.getMarkdown()).toBe(
    "Primero.\n\n## 2 Nueva pieza\n\nSegundo.\n\n## 1 Uno\n\ncuerpo",
  );
});
