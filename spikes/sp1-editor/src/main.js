import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";
import ejemplo from "../fixtures/guion-ejemplo.md?raw";

const CLAVE = "sp1-guion";
const inicial = localStorage.getItem(CLAVE) ?? ejemplo;

const editor = new Editor({
  element: document.querySelector("#editor"),
  extensions: [StarterKit.configure({ link: { openOnClick: false }, trailingNode: false }), Highlight, Markdown],
  content: inicial,
  contentType: "markdown",
});
window.editor = editor;

document.querySelector("#guardar").addEventListener("click", () => {
  localStorage.setItem(CLAVE, editor.getMarkdown() + "\n");
  document.querySelector("#estado").textContent = "guardado";
});

document.querySelectorAll("#barra [data-cmd]").forEach((b) => {
  b.addEventListener("mousedown", (e) => e.preventDefault());
  b.addEventListener("click", () => editor.chain().focus()[b.dataset.cmd]().run());
});
