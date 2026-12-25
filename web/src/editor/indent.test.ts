import { Editor, type Extensions } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, expect, test } from "vitest";

import { movePiece } from "../pieces/pieceOps";
import { speechItems } from "../read-aloud/readAloud";
import { hasPreamble, searchPieces } from "../search/search";
import { editorExtensions } from "./editorExtensions";
import { applyFormat } from "./formats";
import { MAX_INDENT } from "./indent";
import { pieceGuard } from "./pieceGuard";

const editors: Editor[] = [];

function open(markdown: string, extra: Extensions = []) {
  const editor = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    extensions: [...editorExtensions(), ...extra],
    content: markdown,
    contentType: "markdown",
  });
  editors.push(editor);
  return editor;
}

afterEach(() => editors.splice(0).forEach((editor) => editor.destroy()));

function select(editor: Editor, first: string, last = "") {
  let from = -1;
  let to = -1;
  editor.state.doc.descendants((node, pos) => {
    if (node.text?.includes(first) && from === -1) {
      from = pos + node.text.indexOf(first);
    }
    if (last && node.text?.includes(last)) {
      to = pos + node.text.indexOf(last) + last.length;
    }
  });
  editor.view.dispatch(
    editor.state.tr.setSelection(
      TextSelection.create(editor.state.doc, from, last ? to : from),
    ),
  );
}

function press(editor: Editor, key: string, shiftKey = false) {
  const event = new KeyboardEvent("keydown", {
    key,
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  editor.view.dom.dispatchEvent(event);
  return event.defaultPrevented;
}

const body = (editor: Editor) =>
  editor.getMarkdown().replace("## 1 Uno\n\n", "").trim();

const LIST = "- a\n- b\n  - c\n- d";
const doc = (text: string) => `## 1 Uno\n\n${text}\n`;

test("Tab moves the paragraph in, Shift+Tab takes it back out", () => {
  const editor = open(doc("hola\n\nfin"));
  select(editor, "hola");
  expect(press(editor, "Tab")).toBe(true);
  press(editor, "Tab");
  expect(body(editor)).toBe("<!-- sangria: 2 -->\n\nhola\n\nfin");
  press(editor, "Tab", true);
  press(editor, "Tab", true);
  expect(body(editor)).toBe("hola\n\nfin");
});

test.each([
  ["the cursor in the first item", "a", ""],
  ["every item selected", "a", "d"],
])(
  "Tab with %s moves the whole list and Shift+Tab undoes it",
  (_, from, to) => {
    const editor = open(doc(LIST));
    select(editor, from, to);
    press(editor, "Tab");
    expect(body(editor)).toBe(`<!-- sangria: 1 -->\n\n${LIST}`);
    expect(editor.view.dom.querySelectorAll("[data-indent]")).toHaveLength(1);
    press(editor, "Tab", true);
    expect(body(editor)).toBe(LIST);
  },
);

test("Tab in another item still moves only that item", () => {
  const editor = open(doc("- a\n- b\n- c"));
  select(editor, "b");
  press(editor, "Tab");
  expect(body(editor)).toBe("- a\n  - b\n- c");
  press(editor, "Tab", true);
  expect(body(editor)).toBe("- a\n- b\n- c");
});

test("Shift+Tab in any top item of an indented list takes the list out, without breaking it", () => {
  const editor = open(doc(`<!-- sangria: 1 -->\n\n${LIST}`));
  select(editor, "d");
  press(editor, "Tab", true);
  expect(body(editor)).toBe(LIST);
});

test("a selection with paragraphs, lists, quotes and numbered lists moves together", () => {
  const editor = open(doc(`uno\n\n${LIST}\n\n> cita\n\n1. x\n2. y\n\nfin`));
  select(editor, "uno", "y");
  press(editor, "Tab");
  const mark = "<!-- sangria: 1 -->\n\n";
  expect(body(editor)).toBe(
    `${mark}uno\n\n${mark}${LIST}\n\n${mark}> cita\n\n${mark}1. x\n2. y\n\nfin`,
  );
  press(editor, "Tab", true);
  expect(editor.getMarkdown()).not.toContain("sangria");
});

test("the indentation is kept after saving and opening again, and the mark is not shown", () => {
  const markdown = `## 1 Uno\n\n<!-- sangria: 1 -->\n\n${LIST}\n\n<!-- sangria: 3 -->\n\nhola\n\nfin`;
  const editor = open(markdown);
  expect(editor.getMarkdown()).toBe(markdown);
  expect(editor.getText()).not.toContain("sangria");
  expect(open(doc(`<!-- sangria: 1 -->\n${LIST}`)).getMarkdown()).toBe(
    `## 1 Uno\n\n<!-- sangria: 1 -->\n\n${LIST}`,
  );
});

test("a mark with a wrong level or nothing to indent does no harm", () => {
  expect(open(doc("<!-- sangria: 99 -->\n\nhola")).getMarkdown()).toContain(
    `<!-- sangria: ${MAX_INDENT} -->`,
  );
  expect(open("<!-- sangria: 1 -->\n\n## 1 Uno\n\nhola\n").getMarkdown()).toBe(
    "## 1 Uno\n\nhola",
  );
});

test("the text of a mark written by hand in the app stays as text", () => {
  const editor = open(doc("hola"));
  editor.commands.focus("end");
  editor.view.dispatch(editor.state.tr.insertText(" <!-- sangria: 1 -->"));
  expect(open(editor.getMarkdown()).getText()).toContain(
    "hola <!-- sangria: 1 -->",
  );
});

test("Tab never leaves the text, except right after Escape", () => {
  const editor = open(doc("- a\n  - b\n\nfin"));
  select(editor, "Uno");
  expect(press(editor, "Tab")).toBe(true);
  expect(press(editor, "Tab", true)).toBe(true);
  select(editor, "b");
  expect(press(editor, "Tab")).toBe(true);
  expect(body(editor)).toBe("- a\n  - b\n\nfin");
  select(editor, "fin");
  press(editor, "Escape");
  expect(press(editor, "Tab")).toBe(false);
  expect(body(editor)).toBe("- a\n  - b\n\nfin");
  expect(press(editor, "Tab")).toBe(true);
  expect(body(editor)).toContain("<!-- sangria: 1 -->\n\nfin");
});

test("Tab stops at the last level", () => {
  const editor = open(doc("hola"));
  select(editor, "hola");
  for (let i = 0; i < MAX_INDENT + 2; i += 1) {
    expect(press(editor, "Tab")).toBe(true);
  }
  expect(body(editor)).toBe(`<!-- sangria: ${MAX_INDENT} -->\n\nhola`);
});

test("Tab adds spaces in a code block and changes cell in a table", () => {
  const code = open(doc("```\nx\n```"));
  select(code, "x");
  press(code, "Tab");
  expect(body(code)).toBe("```\n    x\n```");
  const table = open(doc("| A | B |\n| --- | --- |\n| c | d |"));
  select(table, "c");
  const before = table.getMarkdown();
  press(table, "Tab");
  expect(table.state.selection.$from.parent.textContent).toBe("d");
  expect(table.getMarkdown()).toBe(before);
});

test("Enter keeps the indentation and Backspace at the start removes one level", () => {
  const editor = open(doc("<!-- sangria: 2 -->\n\nhola"));
  editor.commands.focus("end");
  press(editor, "Enter");
  editor.view.dispatch(editor.state.tr.insertText("dos"));
  expect(body(editor)).toBe(
    "<!-- sangria: 2 -->\n\nhola\n\n<!-- sangria: 2 -->\n\ndos",
  );
  select(editor, "dos");
  press(editor, "Backspace");
  expect(body(editor)).toContain("<!-- sangria: 1 -->\n\ndos");
});

test("an indented paragraph turned into a list keeps its indentation", () => {
  const editor = open(doc("<!-- sangria: 2 -->\n\nhola"));
  select(editor, "hola");
  editor.commands.toggleBulletList();
  expect(body(editor)).toBe("<!-- sangria: 2 -->\n\n- hola");
});

test("undo takes the indentation back", () => {
  const editor = open(doc("hola"));
  select(editor, "hola");
  press(editor, "Tab");
  editor.commands.undo();
  expect(body(editor)).toBe("hola");
});

test("moving a piece keeps the indentation; search, outline and read aloud ignore the mark", () => {
  const markdown =
    "## 1 Uno\n\n<!-- sangria: 1 -->\n\n- a\n- b\n\n## 2 Dos\n\nfin\n";
  const editor = open(markdown);
  expect(JSON.stringify(speechItems(editor.state.doc, null))).not.toContain(
    "sangria",
  );
  const transaction = movePiece(editor.state, "2", "1");
  editor.view.dispatch(transaction!);
  expect(editor.getMarkdown()).toBe(
    "## 2 Dos\n\nfin\n\n## 1 Uno\n\n<!-- sangria: 1 -->\n\n- a\n- b",
  );
  const pieces = [{ id: "1", title: "Uno" }];
  expect(searchPieces(markdown, pieces, "sangria", "titles+body")).toEqual([]);
  expect(hasPreamble(`<!-- sangria: 1 -->\n\n${markdown}`)).toBe(false);
});

test.each([
  ["> <!-- sangria: 1 -->\n> cita\n\nfin", ["cita", "fin"]],
  ["- <!-- sangria: 1 -->\n  uno\n- dos", ["uno", "dos"]],
])(
  "a mark written inside another block does not blank the script: %s",
  (text, words) => {
    const editor = open(doc(text));
    for (const word of ["Uno", ...words]) {
      expect(editor.getText()).toContain(word);
    }
    expect(editor.getMarkdown()).not.toContain("sangria");
  },
);

test.each([
  ["a quote", "> ```\n> x\n> ```"],
  ["the first item", "- a\n\n  ```\n  x\n  ```\n- b"],
  ["another item", "- a\n- b\n\n  ```\n  x\n  ```"],
])(
  "Tab in code inside %s adds spaces and Shift+Tab removes them",
  (_, text) => {
    const editor = open(doc(text));
    const before = editor.getMarkdown();
    select(editor, "x");
    expect(press(editor, "Tab")).toBe(true);
    expect(editor.state.selection.$from.parent.textContent).toBe("    x");
    expect(editor.getMarkdown()).not.toContain("sangria");
    expect(press(editor, "Tab", true)).toBe(true);
    expect(editor.getMarkdown()).toBe(before);
  },
);

test("Tab with several lines of code selected moves each one", () => {
  const editor = open(doc("```\nuno\ndos\ntres\n```"));
  const start = editor.state.doc.firstChild!.nodeSize + 1;
  editor.commands.setTextSelection({ from: start + 1, to: start + 6 });
  press(editor, "Tab");
  expect(body(editor)).toBe("```\n    uno\n    dos\ntres\n```");
  press(editor, "Tab", true);
  expect(body(editor)).toBe("```\nuno\ndos\ntres\n```");
});

test("Tab in a table inside a quote changes cell", () => {
  const editor = open(doc("> | A | B |\n> | --- | --- |\n> | c | d |"));
  select(editor, "c");
  press(editor, "Tab");
  expect(editor.state.selection.$from.parent.textContent).toBe("d");
  expect(editor.getMarkdown()).not.toContain("sangria");
});

test("in a list inside a quote, the first item moves the quote and another one only itself", () => {
  const editor = open(doc("> - a\n> - b"));
  select(editor, "a");
  press(editor, "Tab");
  expect(body(editor)).toBe("<!-- sangria: 1 -->\n\n> - a\n> - b");
  press(editor, "Tab", true);
  select(editor, "b");
  press(editor, "Tab");
  expect(body(editor)).toBe("> - a\n>   - b");
});

test("a selection that ends right where a list starts leaves the list out", () => {
  const editor = open(doc("hola\n\n- a\n- b"));
  select(editor, "hola");
  const { from } = editor.state.selection;
  editor.commands.setTextSelection({ from, to: from + 8 });
  expect(editor.state.selection.$to.parent.textContent).toBe("a");
  press(editor, "Tab");
  expect(body(editor)).toBe("<!-- sangria: 1 -->\n\nhola\n\n- a\n- b");
});

test("a list below an indented one stays apart when opened again", () => {
  const editor = open(doc("- a\n\nmedio\n\n- b"));
  select(editor, "medio", "medio");
  editor.commands.deleteSelection();
  select(editor, "a");
  press(editor, "Tab");
  const again = open(editor.getMarkdown());
  const indents = [...again.view.dom.querySelectorAll("ul")].map((list) =>
    list.getAttribute("data-indent"),
  );
  expect(indents).toEqual(["1", null]);
  expect(again.getMarkdown()).toBe(editor.getMarkdown());
});

test("Backspace also takes out the first paragraph below a title", () => {
  const editor = open(doc("<!-- sangria: 1 -->\n\nhola"), [
    pieceGuard(() => undefined),
  ]);
  select(editor, "hola");
  press(editor, "Backspace");
  expect(body(editor)).toBe("hola");
});

test.each(["bulletList", "blockquote"] as const)(
  "pressing %s twice keeps the indentation",
  (name) => {
    const editor = open(doc("<!-- sangria: 2 -->\n\nhola"));
    select(editor, "hola");
    applyFormat(editor, name);
    expect(editor.isActive(name)).toBe(true);
    applyFormat(editor, name);
    expect(body(editor)).toBe("<!-- sangria: 2 -->\n\nhola");
  },
);
