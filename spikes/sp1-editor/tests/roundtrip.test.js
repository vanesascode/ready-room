import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";

const original = readFileSync("fixtures/guion-ejemplo.md", "utf8").replace(/\r\n/g, "\n");

function vuelta(md) {
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: [StarterKit, Highlight, Markdown],
    content: md,
    contentType: "markdown",
  });
  const out = editor.getMarkdown();
  editor.destroy();
  return out;
}

const v1 = vuelta(original);
const v2 = vuelta(v1);
writeFileSync("out/vuelta1.md", v1);
writeFileSync("out/vuelta2.md", v2);

const piezas = (m) => [...m.matchAll(/^## ([A-Z]\d+) (.*)$/gm)].map((x) => `${x[1]} ${x[2]}`);
const enlaces = (m) => [...m.matchAll(/\[([^\]]+)\]\(#([A-Z]\d+)\)/g)].map((x) => `${x[1]}->${x[2]}`);
const cuenta = (m, re) => (m.match(re) || []).length;

describe("A15: ida y vuelta del guion de ejemplo", () => {
  it("conserva las piezas con su ID y su título, en orden", () => {
    expect(piezas(v1)).toEqual(piezas(original));
  });
  it("conserva los enlaces de concepto a #ID", () => {
    expect(enlaces(v1)).toEqual(enlaces(original));
  });
  it("conserva los resaltados ==texto==", () => {
    expect(cuenta(v1, /==[^=\n]+==/g)).toBe(cuenta(original, /==[^=\n]+==/g));
  });
  it("conserva negrita y cursiva", () => {
    expect(cuenta(v1, /\*\*[^*\n]+\*\*/g)).toBe(cuenta(original, /\*\*[^*\n]+\*\*/g));
    expect(cuenta(v1, /(?<!\*)\*[^*\n]+\*(?!\*)/g)).toBe(cuenta(original, /(?<!\*)\*[^*\n]+\*(?!\*)/g));
  });
  it("conserva citas y listas", () => {
    expect(cuenta(v1, /^> /gm)).toBe(cuenta(original, /^> /gm));
    expect(cuenta(v1, /^- /gm)).toBe(cuenta(original, /^- /gm));
    expect(cuenta(v1, /^\d+\. /gm)).toBe(cuenta(original, /^\d+\. /gm));
  });
  it("el texto es idéntico al original (comparación exacta; el salto de línea final se añade al guardar)", () => {
    expect(v1 + "\n").toBe(original);
  });
});

describe("Estabilidad", () => {
  it("una segunda vuelta no cambia nada", () => {
    expect(v2).toBe(v1);
  });
});

describe("Casos límite: sin cambios", () => {
  const casos = {
    "pieza sin cuerpo": "## A1 Solo título\n\n## A2 Otra\n\nTexto.",
    "resaltado con negrita dentro": "## A1 T\n\n==uno **dos** tres==",
    "cita con lista": "## A1 T\n\n> - uno\n> - dos",
    "tildes y eñes": "## A1 Año nuevo\n\nCañón, corazón y ¿qué?",
  };
  for (const [nombre, md] of Object.entries(casos)) {
    it(`${nombre}: idéntico y estable`, () => {
      const a = vuelta(md);
      expect(a).toBe(md);
      expect(vuelta(a)).toBe(a);
    });
  }
  it("entrada con finales de línea de Windows (CRLF) se lee igual", () => {
    expect(vuelta(original.replace(/\n/g, "\r\n")) + "\n").toBe(original);
  });
});

describe("Casos límite: el editor normaliza (mismo significado, y estable)", () => {
  const normaliza = {
    "título vacío tras el ID: quita el espacio final, el ID se conserva": ["## A1 \n\nTexto.", "## A1\n\nTexto."],
    "resaltado y enlace: el resaltado pasa dentro del enlace": [
      "## A1 T\n\n==[caché](#B4)== y [otro](#B5).",
      "## A1 T\n\n[==caché==](#B4) y [otro](#B5).",
    ],
    "asteriscos y guiones bajos sueltos: los escapa con barra": [
      "## A1 T\n\n2 * 3 = 6 y a_b_c",
      "## A1 T\n\n2 \\* 3 = 6 y a\\_b\\_c",
    ],
  };
  for (const [nombre, [entrada, esperado]] of Object.entries(normaliza)) {
    it(nombre, () => {
      const a = vuelta(entrada);
      expect(a).toBe(esperado);
      expect(vuelta(a)).toBe(a);
    });
  }
});
