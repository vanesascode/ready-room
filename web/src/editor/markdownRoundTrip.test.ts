import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, expect, test } from "vitest";

import example from "../../../server/src/server/example/example-script.md?raw";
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

test.each([
  '<mark data-color="amber">SELECT [s.id](http://s.id), a\\_b, **n**, *c* \\[x\\]</mark>',
  '<mark data-color="pink">a &lt;b&gt; &amp; c `</mark>` d</mark> fin',
  "==row\\_factory=dict\\_row==",
  "==a \\=\\= b==",
  "*<u>cursiva y subrayado</u>* y ==azul==",
  '<mark data-color="blue">=a=</mark>',
  '<mark data-color="blue">a \\=\\=</mark>',
])("«%s» is saved unchanged however many times it is opened", (line) => {
  const markdown = `## 1 Uno\n\n${line}`;
  const editor = reopened(markdown);
  expect(editor.getHTML()).toContain("<mark");
  expect(editor.getMarkdown()).toBe(markdown);
});

test("bold and italic written as HTML keep the text inside them", () => {
  const editor = open("## 1 Uno\n\n<strong>a\\_b</strong> y <em>c\\_d</em>");
  expect(editor.getMarkdown()).toBe("## 1 Uno\n\n**a\\_b** y *c\\_d*");
});

function typeText(editor: Editor, text: string) {
  const { view } = editor;
  for (const char of text) {
    const { from, to } = view.state.selection;
    if (
      !view.someProp("handleTextInput", (handle) =>
        handle(view, from, to, char, () => view.state.tr.insertText(char)),
      )
    ) {
      view.dispatch(view.state.tr.insertText(char));
    }
  }
}

const pasteText = (editor: Editor, text: string) =>
  editor.view.pasteText(text, new Event("paste") as ClipboardEvent);

test.each([
  ["typed", typeText],
  ["pasted", pasteText],
])("names with underscores keep them when %s and saved", (_how, write) => {
  const editor = open("## 1 Uno\n\nfichero\n");
  editor.commands.focus("end");
  write(editor, " __init__.py y _privado_ x");
  expect(editor.getText()).toContain("fichero __init__.py y _privado_ x");
  const again = open(editor.getMarkdown());
  expect(again.getText()).toContain("fichero __init__.py y _privado_ x");
  expect(again.getHTML()).not.toMatch(/<strong|<em/);
});

test.each([
  ["typed", typeText],
  ["pasted", pasteText],
])("asterisks still give bold and italic when %s", (_how, write) => {
  const editor = open("## 1 Uno\n\nun\n");
  editor.commands.focus("end");
  write(editor, " **fuerte** y *suave*");
  expect(editor.getMarkdown()).toContain("un **fuerte** y *suave*");
});

test.each([
  ["typed", typeText],
  ["pasted", pasteText],
])("code with == stays as text when %s and saved", (_how, write) => {
  const code = "if a==b, c==d or a == b and c == d or a === b, c === d";
  const editor = open("## 1 Uno\n\nun\n");
  editor.commands.focus("end");
  write(editor, ` ${code} fin`);
  expect(editor.getHTML()).not.toContain("<mark");
  const again = open(editor.getMarkdown());
  expect(again.getText()).toContain(code);
  expect(again.getHTML()).not.toContain("<mark");
  expect(again.getMarkdown()).toBe(editor.getMarkdown());
});

test("names with underscores written in the file open as text and keep them after saving", () => {
  const line = "usa __init__.py, _privado_, mi_var y __dos palabras__ aquí";
  const editor = open(`## 1 El __main__\n\n${line}\n`);
  expect(editor.getText()).toContain("El __main__");
  expect(editor.getText()).toContain(line);
  expect(editor.getHTML()).not.toMatch(/<strong|<em/);
  const again = open(editor.getMarkdown());
  expect(again.getText()).toContain(line);
  expect(again.getMarkdown()).toBe(editor.getMarkdown());
});

test("underscores inside other formats, links and code open unchanged", () => {
  const editor = open(
    "## 1 Uno\n\n**a_b_c** *d_e* ==f_g== [h_i](https://x.com/j_k_l) `m_n` https://x.com/o_p_q ver r_s@x.com\n\n___\n",
  );
  const html = editor.getHTML();
  expect(html).toContain("<strong>a_b_c</strong>");
  expect(html).toContain("<em>d_e</em>");
  expect(html).toContain("f_g</mark>");
  expect(html).toContain('href="https://x.com/j_k_l"');
  expect(html).toContain("<code>m_n</code>");
  expect(html).toContain('href="https://x.com/o_p_q"');
  expect(html).toContain('href="mailto:r_s@x.com"');
  expect(html).toContain("<hr");
});

test("== inside code is saved without escapes", () => {
  const markdown = "## 1 Uno\n\n`a == b`\n\n```\nc == d\n```";
  expect(open(markdown).getMarkdown()).toBe(markdown);
});

test.each([
  ["typed", typeText],
  ["pasted", pasteText],
])("== around a text still highlights it when %s", (_how, write) => {
  const editor = open("## 1 Uno\n\nun\n");
  editor.commands.focus("end");
  write(editor, " ==dos palabras==");
  expect(editor.getMarkdown()).toContain("un ==dos palabras==");
});

test.each([
  ["typed", typeText],
  ["pasted", pasteText],
])("only web addresses become links when %s, not file names", (_how, write) => {
  const editor = open("## 1 Uno\n\nun\n");
  editor.commands.focus("end");
  write(editor, " main.py y s.id en https://example.com/a fin");
  expect(editor.getHTML().match(/href="[^"]*"/g)).toEqual([
    'href="https://example.com/a"',
  ]);
});

function selectText(editor: Editor, text: string) {
  let from = -1;
  editor.state.doc.descendants((node, pos) => {
    if (from === -1 && node.isText && node.text?.includes(text)) {
      from = pos + node.text.indexOf(text);
    }
  });
  editor.view.dispatch(
    editor.state.tr.setSelection(
      TextSelection.create(editor.state.doc, from, from + text.length),
    ),
  );
}

test("A19: bold, italic, list, quote and highlight are saved as Markdown and reopen the same", () => {
  const editor = open(
    "## 1 Uno\n\nAlfa beta gama.\n\nUna lista.\n\nUna cita.\n",
  );
  selectText(editor, "Alfa");
  editor.commands.toggleBold();
  selectText(editor, "beta");
  editor.commands.toggleItalic();
  selectText(editor, "gama");
  editor.commands.toggleHighlight();
  selectText(editor, "Una lista");
  editor.commands.toggleBulletList();
  selectText(editor, "Una cita");
  editor.commands.toggleBlockquote();

  const saved = editor.getMarkdown();
  expect(saved).toContain("**Alfa** *beta* ==gama==.");
  expect(saved).toContain("- Una lista.");
  expect(saved).toContain("> Una cita.");
  expect(open(saved).getJSON()).toEqual(editor.getJSON());
});

test("A15: the example script, with its pieces, links and every format, is saved exactly as it was", () => {
  expect(example).toMatch(/\*\*\S/);
  expect(example).toMatch(
    /(?<![*\w])\*[^*\s][^*]*\*(?!\*)|(?<!\w)_[^_]+_(?!\w)/,
  );
  expect(example).toMatch(/^- /m);
  expect(example).toMatch(/^> /m);
  expect(example).toContain("==");
  expect(example).toContain("](#");

  const editor = open(example);
  const pieceIds: string[] = [];
  editor.state.doc.descendants((node) => {
    if (node.attrs.pieceId) {
      pieceIds.push(node.attrs.pieceId as string);
    }
  });
  expect(pieceIds).toEqual(
    [...example.matchAll(/^## (\S+) /gm)].map((match) => match[1]),
  );
  expect(pieceIds).toHaveLength(18);

  expect(editor.getMarkdown()).toBe(example.trimEnd());
  expect(reopened(example).getMarkdown()).toBe(example.trimEnd());
});
