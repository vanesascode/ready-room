import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, expect, test, vi } from "vitest";

import { editorExtensions } from "../editorExtensions";
import { addPiece, deletePiece, listPieces, movePiece } from "../pieceOps";
import { pieceGuard, type Rejection } from "../pieceGuard";

const SCRIPT = "## 1 Uno\n\nTexto uno.\n\n## 2 Dos\n\nTexto dos.\n";

const editors: Editor[] = [];

function open(markdown = SCRIPT) {
  const rejected = vi.fn<(kind: Rejection) => void>();
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: [...editorExtensions(), pieceGuard(rejected)],
    content: markdown,
    contentType: "markdown",
  });
  editors.push(editor);
  return { editor, rejected };
}

afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy());
});

const ids = (editor: Editor) =>
  listPieces(editor.state.doc).map((piece) => piece.id);

const titles = (editor: Editor) =>
  listPieces(editor.state.doc).map((piece) => piece.title);

function place(editor: Editor, text: string, offset = 0) {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found === -1 && node.isText && node.text?.includes(text)) {
      found = pos + (node.text?.indexOf(text) ?? 0) + offset;
    }
  });
  editor.view.dispatch(
    editor.state.tr.setSelection(TextSelection.create(editor.state.doc, found)),
  );
}

function selectTitle(editor: Editor, piece: number) {
  const { from, to } = listPieces(editor.state.doc)[piece];
  const end = editor.state.doc.resolve(from + 1).end();
  editor.view.dispatch(
    editor.state.tr.setSelection(
      TextSelection.create(editor.state.doc, from + 1, end),
    ),
  );
  return { from, to };
}

function press(editor: Editor, key: string) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
  });
  editor.view.someProp("handleKeyDown", (handler) =>
    handler(editor.view, event),
  );
}

test("the title does not contain the number: it is a separate piece attribute", () => {
  const { editor } = open();
  expect(titles(editor)).toEqual(["Uno", "Dos"]);
  expect(editor.getMarkdown()).toContain("## 1 Uno");
});

test("typing in a title is allowed", () => {
  const { editor, rejected } = open();
  place(editor, "Uno", 3);
  editor.view.dispatch(editor.state.tr.insertText("!"));
  expect(editor.getMarkdown()).toContain("## 1 Uno!");
  expect(rejected).not.toHaveBeenCalled();
});

test("anything typed at the start of a title can be erased again", () => {
  const { editor, rejected } = open();
  place(editor, "Uno");
  editor.view.dispatch(editor.state.tr.insertText("4"));
  expect(editor.getMarkdown()).toContain("## 1 4Uno");
  const { from } = editor.state.selection;
  editor.view.dispatch(editor.state.tr.delete(from - 1, from));
  expect(editor.getMarkdown()).toContain("## 1 Uno");
  expect(rejected).not.toHaveBeenCalled();
});

test("the whole title can be erased and written again, and the piece keeps its number", () => {
  const { editor, rejected } = open();
  selectTitle(editor, 0);
  editor.view.dispatch(editor.state.tr.deleteSelection());
  expect(titles(editor)).toEqual(["", "Dos"]);
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(editor.getMarkdown()).toContain("## 1\n");
  editor.view.dispatch(editor.state.tr.insertText("Apertura"));
  expect(editor.getMarkdown()).toContain("## 1 Apertura");
  expect(rejected).not.toHaveBeenCalled();
});

test("selecting a whole title and typing renames it", () => {
  const { editor, rejected } = open();
  selectTitle(editor, 1);
  editor.view.dispatch(editor.state.tr.insertText("Producto"));
  expect(titles(editor)).toEqual(["Uno", "Producto"]);
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(rejected).not.toHaveBeenCalled();
});

test("a title can contain what looks like a heading marker or a number", () => {
  const { editor, rejected } = open();
  place(editor, "Uno", 3);
  editor.view.dispatch(editor.state.tr.insertText(" ## 5 y # 7"));
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(editor.getMarkdown()).toContain("## 1 Uno ## 5 y # 7");
  expect(rejected).not.toHaveBeenCalled();
});

test("a piece with an empty title is read back from the markdown without losing its number", () => {
  const { editor } = open("## 3\n\ntexto\n");
  expect(ids(editor)).toEqual(["3"]);
  expect(titles(editor)).toEqual([""]);
  expect(editor.getMarkdown()).toContain("## 3");
});

test("Backspace at the start of a title would merge two pieces: nothing happens, without a message", () => {
  const { editor, rejected } = open();
  place(editor, "Dos");
  press(editor, "Backspace");
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(editor.getMarkdown()).toContain("## 2 Dos");
  expect(rejected).not.toHaveBeenCalled();
});

test("Backspace in an empty title does not remove the piece, without a message", () => {
  const { editor, rejected } = open();
  selectTitle(editor, 1);
  editor.view.dispatch(editor.state.tr.deleteSelection());
  press(editor, "Backspace");
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(rejected).not.toHaveBeenCalled();
});

test("selecting across two pieces and deleting does nothing, without a message", () => {
  const { editor, rejected } = open();
  let from = 0;
  let to = 0;
  editor.state.doc.descendants((node, pos) => {
    if (node.isText && node.text === "Texto uno.") {
      from = pos + 2;
    }
    if (node.isText && node.text === "Dos") {
      to = pos + 2;
    }
  });
  editor.view.dispatch(editor.state.tr.delete(from, to));
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(rejected).not.toHaveBeenCalled();
});

test("turning a paragraph into a heading is rejected with the create message", () => {
  const { editor, rejected } = open();
  place(editor, "Texto uno.");
  const { $from } = editor.state.selection;
  editor.view.dispatch(
    editor.state.tr.setNodeMarkup(
      $from.before(),
      editor.state.schema.nodes.heading,
      {
        level: 2,
      },
    ),
  );
  expect(editor.state.doc.child(1).type.name).toBe("paragraph");
  expect(rejected).toHaveBeenCalledWith("create");
});

test("typing a number in a heading that is not a piece does not turn it into one", () => {
  const { editor, rejected } = open("## 1 Uno\n\n## Notas\n\ntexto\n");
  place(editor, "Notas");
  editor.view.dispatch(
    editor.state.tr.insertText("5 ", editor.state.selection.from),
  );
  expect(editor.getMarkdown()).toContain("## Notas");
  expect(ids(editor)).toEqual(["1"]);
  expect(rejected).toHaveBeenCalledWith("create");
});

test("pasting pieces is rejected with the create message", () => {
  const { editor, rejected } = open();
  place(editor, "Texto uno.");
  editor.commands.insertContent("## 7 Pegada\n\ntexto", {
    contentType: "markdown",
  });
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(rejected).toHaveBeenCalledWith("create");
});

test("the actions of the buttons are not rejected", () => {
  const { editor, rejected } = open();
  const added = addPiece(editor.state, "1", "Nueva pieza");
  editor.view.dispatch(added.transaction);
  expect(ids(editor)).toEqual(["1", "3", "2"]);
  editor.view.dispatch(movePiece(editor.state, "3", null)!);
  expect(ids(editor)).toEqual(["1", "2", "3"]);
  editor.view.dispatch(deletePiece(editor.state, "3")!.transaction);
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(rejected).not.toHaveBeenCalled();
});

test("undo and redo of an added, moved and deleted piece are not rejected", () => {
  const { editor, rejected } = open();
  editor.view.dispatch(addPiece(editor.state, "1", "Nueva pieza").transaction);
  editor.view.dispatch(movePiece(editor.state, "3", null)!);
  editor.view.dispatch(deletePiece(editor.state, "1")!.transaction);
  expect(ids(editor)).toEqual(["2", "3"]);
  editor.commands.undo();
  expect(ids(editor)).toEqual(["1", "2", "3"]);
  editor.commands.undo();
  expect(ids(editor)).toEqual(["1", "3", "2"]);
  editor.commands.undo();
  expect(ids(editor)).toEqual(["1", "2"]);
  editor.commands.redo();
  expect(ids(editor)).toEqual(["1", "3", "2"]);
  expect(rejected).not.toHaveBeenCalled();
});

test("Enter in a title moves to the body instead of splitting the title", () => {
  const { editor, rejected } = open();
  place(editor, "Uno", 1);
  press(editor, "Enter");
  expect(ids(editor)).toEqual(["1", "2"]);
  expect(titles(editor)).toEqual(["Uno", "Dos"]);
  expect(editor.state.selection.$from.parent.textContent).toBe("Texto uno.");
  expect(rejected).not.toHaveBeenCalled();
});

test("Enter in the title of a piece without body creates a body paragraph", () => {
  const { editor } = open("## 1 Uno\n\n## 2 Dos\n");
  place(editor, "Uno");
  press(editor, "Enter");
  expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
  expect(editor.state.selection.$from.parent.content.size).toBe(0);
  expect(ids(editor)).toEqual(["1", "2"]);
});

test("Enter in a normal paragraph still starts a new paragraph", () => {
  const { editor } = open();
  place(editor, "Texto uno.", 10);
  editor.commands.keyboardShortcut("Enter");
  expect(editor.state.selection.$from.parent.content.size).toBe(0);
  expect(editor.getMarkdown()).toContain("Texto uno.");
});

function reopen(editor: Editor) {
  return open(editor.getMarkdown()).editor;
}

test("pasting plain text that looks like a piece line is rejected, so it never becomes a piece on reload", () => {
  const { editor, rejected } = open();
  place(editor, "Texto uno.");
  editor.commands.insertContent({ type: "text", text: "## 5 Pegado" });
  expect(rejected).toHaveBeenCalledWith("create");
  expect(ids(reopen(editor))).toEqual(["1", "2"]);
});

test("a paragraph can start looking like a piece only if it did so before", () => {
  const { editor, rejected } = open();
  place(editor, "Texto uno.");
  editor.view.dispatch(editor.state.tr.insertText("x## 5 algo"));
  editor.view.dispatch(
    editor.state.tr.delete(
      editor.state.selection.from - 10,
      editor.state.selection.from - 9,
    ),
  );
  expect(rejected).toHaveBeenCalledWith("create");
  expect(ids(reopen(editor))).toEqual(["1", "2"]);
});

test("Shift+Enter in a title does nothing", () => {
  const { editor } = open();
  place(editor, "Uno", 1);
  press(editor, "Enter");
  place(editor, "Uno", 1);
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    shiftKey: true,
    bubbles: true,
    cancelable: true,
  });
  editor.view.someProp("handleKeyDown", (handler) =>
    handler(editor.view, event),
  );
  expect(titles(editor)).toEqual(["Uno", "Dos"]);
  expect(titles(reopen(editor))).toEqual(["Uno", "Dos"]);
});

test("Backspace at the start of the body and Delete at the end of the title do not merge them", () => {
  const { editor } = open();
  place(editor, "Texto uno.");
  press(editor, "Backspace");
  expect(titles(editor)).toEqual(["Uno", "Dos"]);
  place(editor, "Uno", 3);
  press(editor, "Delete");
  expect(titles(editor)).toEqual(["Uno", "Dos"]);
});

test("a title ending in # keeps it after saving and reloading", () => {
  const { editor } = open();
  place(editor, "Uno", 3);
  editor.view.dispatch(editor.state.tr.insertText(" #"));
  expect(titles(reopen(editor))).toEqual(["Uno #", "Dos"]);
});

test("a new piece with an empty title can be added", () => {
  const { editor, rejected } = open();
  editor.view.dispatch(addPiece(editor.state, "1", "").transaction);
  expect(ids(editor)).toEqual(["1", "3", "2"]);
  expect(titles(editor)).toEqual(["Uno", "", "Dos"]);
  expect(titles(reopen(editor))).toEqual(["Uno", "", "Dos"]);
  expect(rejected).not.toHaveBeenCalled();
});

test("text typed as ## in a paragraph stays plain text, with no message, after saving and reloading", () => {
  const { editor, rejected } = open();
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.splitBlock();
  for (const char of "## sdf") {
    const { from, to } = editor.state.selection;
    const handled = editor.view.someProp("handleTextInput", (handler) =>
      handler(editor.view, from, to, char, () =>
        editor.state.tr.insertText(char, from, to),
      ),
    );
    if (!handled) {
      editor.view.dispatch(editor.state.tr.insertText(char, from, to));
    }
  }
  expect(rejected).not.toHaveBeenCalled();
  const reopened = reopen(editor);
  expect(ids(reopened)).toEqual(["1", "2"]);
  expect(reopened.getMarkdown()).toContain("\\## sdf");
  expect(reopened.state.doc.lastChild?.type.name).toBe("paragraph");
  expect(reopened.state.doc.lastChild?.textContent).toBe("## sdf");
});
