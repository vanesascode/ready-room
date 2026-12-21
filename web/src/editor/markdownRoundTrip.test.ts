import { Editor } from "@tiptap/core";
import { afterEach, expect, test } from "vitest";

import { editorExtensions } from "./editorExtensions";

const editors: Editor[] = [];

function open(markdown: string) {
  const editor = new Editor({
    extensions: editorExtensions(),
    content: markdown,
    contentType: "markdown",
  });
  editors.push(editor);
  return editor;
}

const reopened = (markdown: string) => open(open(markdown).getMarkdown());

afterEach(() => editors.splice(0).forEach((editor) => editor.destroy()));

test("a Markdown table opens as a table and keeps its cells after saving", () => {
  const editor = reopened(
    "## 1 Uno\n\n| Qué | Prueba |\n| --- | --- |\n| ==Criterio== | Línea uno<br>Línea dos |\n",
  );
  const json = JSON.stringify(editor.getJSON());
  expect(json).toContain('"type":"table"');
  expect(json).toContain('"type":"tableHeader"');
  expect(json).toContain('"type":"highlight"');
  expect(editor.getText()).toContain("Línea uno");
  expect(editor.getText()).toContain("Línea dos");
  expect(editor.getMarkdown()).toMatch(/\| Qué\s+\| Prueba\s+\|/);
  expect(editor.getMarkdown()).toContain("Línea uno<br>Línea dos");
});

test.each([
  ["+ software", "\\+ software"],
  ["- spec first", "\\- spec first"],
  ["* nota", "\\* nota"],
  ["1. uno", "1\\. uno"],
  ["ej. mi método", "ej\\. mi método"],
])(
  "a paragraph that starts with «%s» stays a paragraph after saving",
  (text, saved) => {
    const markdown = `## 1 Uno\n\n${saved}\n`;
    const editor = reopened(markdown);
    const types = editor.getJSON().content?.map((node) => node.type);
    expect(types).toEqual(["heading", "paragraph"]);
    expect(editor.getText()).toContain(text);
    expect(editor.getMarkdown()).toBe(markdown.trimEnd());
  },
);

test.each(["- segunda", "1. segunda", "---", "===", "***"])(
  "a line that starts with «%s» after a line break stays text after saving",
  (line) => {
    const editor = new Editor({
      extensions: editorExtensions(),
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "primera" },
              { type: "hardBreak" },
              { type: "text", text: line },
            ],
          },
        ],
      },
    });
    editors.push(editor);
    const again = open(editor.getMarkdown());
    expect(again.getJSON().content?.map((node) => node.type)).toEqual([
      "paragraph",
    ]);
    expect(again.getText()).toContain(line);
  },
);

test.each(["---", "***", "___"])(
  "a paragraph that is only «%s» stays text after saving",
  (line) => {
    const editor = open(`## 1 Uno\n\n\\${line}\n`);
    const again = open(editor.getMarkdown());
    expect(again.getJSON().content?.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
    ]);
    expect(again.getText()).toContain(line);
  },
);

test("a coloured highlight opens with its colour and is saved unchanged; blue stays ==", () => {
  const markdown =
    '## 1 Uno\n\nUna <mark data-color="pink">rosa</mark>, una <mark data-color="amber">amarilla</mark> y ==azul==.\n';
  const editor = open(markdown);
  expect(editor.getHTML()).toContain('<mark data-color="pink"');
  expect(editor.getMarkdown()).toBe(markdown.trimEnd());
});

test("an unknown highlight colour opens and is saved as the default blue", () => {
  const editor = open(
    '## 1 Uno\n\nUn <mark data-color="verde">color raro</mark>.\n',
  );
  expect(editor.getMarkdown()).toContain("Un ==color raro==.");
});
