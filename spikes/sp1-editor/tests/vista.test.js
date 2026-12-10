import { it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";

it("genera out/vista.html para mirarlo en el navegador", () => {
  const md = readFileSync("fixtures/guion-ejemplo.md", "utf8");
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: [StarterKit, Highlight, Markdown],
    content: md,
    contentType: "markdown",
  });
  const html = editor.getHTML();
  const marcados = (html.match(/<mark/g) || []).length;
  const enlaces = (html.match(/<a [^>]*href="#/g) || []).length;
  writeFileSync(
    "out/vista.html",
    `<!doctype html><meta charset="utf-8"><title>SP1 vista</title>
<style>body{font:16px/1.5 system-ui;max-width:760px;margin:2rem auto;padding:0 1rem}
mark{background:#DAA7D3;color:#222;padding:0 .15em}a{color:#0a58ca}
h2{border-top:1px solid #ccc;padding-top:1rem}blockquote{border-left:4px solid #ccc;margin:0;padding-left:1rem;color:#444}
.nota{background:#f4f4f4;padding:.6rem 1rem;border-radius:6px}</style>
<p class="nota">Vista estática de lo que TipTap entiende del guion de ejemplo: ${marcados} resaltados (rosa) y ${enlaces} enlaces a piezas (azul, pulsa uno y salta a su pieza).</p>
${html.replace(/<h2>([A-Z]\d+) /g, (m, id) => `<h2 id="${id}"><small style="color:#888">${id}</small> `)}`,
  );
  editor.destroy();
});
