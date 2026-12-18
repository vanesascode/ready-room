import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "../ScriptDocument.vue";

type Put = { revision: string; markdown: string; backup?: boolean };

const SCRIPT =
  "## 1 Uno\n\nVer [dos](#2).\n\n## 2 Dos\n\nTexto dos.\n\n## 3 Tres\n\nTexto tres.\n";

const piecesOf = (markdown: string) =>
  [...markdown.matchAll(/^## (\d+)(?: (.*))?$/gm)].map((match) => ({
    id: match[1],
    title: match[2] ?? "",
  }));

function stubServer(options: { script?: string; fail?: () => boolean } = {}) {
  const script = options.script ?? SCRIPT;
  const puts: Put[] = [];
  let count = 0;
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      const body = JSON.parse(init.body as string) as Put;
      puts.push(body);
      if (options.fail?.()) {
        return Promise.reject(new Error("offline"));
      }
      count += 1;
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          revision: `r${count}`,
          pieces: piecesOf(body.markdown),
          guardadoEn: "2026-12-17T10:00:00Z",
        }),
      });
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () =>
        url.startsWith("/api/health")
          ? { status: "ok" }
          : { markdown: script, pieces: piecesOf(script), revision: "r0" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return puts;
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(options?: Parameters<typeof stubServer>[0]) {
  const puts = stubServer(options);
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  const editor = () =>
    (wrapper.findComponent(ScriptDocument).vm as unknown as { editor: Editor })
      .editor;
  return { wrapper, puts, editor };
}

async function startEditing(wrapper: ReturnType<typeof mount>) {
  await wrapper.get("[data-testid=mode]").trigger("click");
}

async function openPiece(wrapper: ReturnType<typeof mount>, index: number) {
  await wrapper.findAll("[data-testid=outline-item]")[index].trigger("click");
}

const headings = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll(".tiptap h2").map((heading) => heading.text());

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("the piece buttons are only there while editing", async () => {
  const { wrapper } = await open();
  expect(wrapper.find("[data-testid=add-piece]").exists()).toBe(false);
  expect(wrapper.find("[data-testid=delete-piece]").exists()).toBe(false);
  await startEditing(wrapper);
  expect(wrapper.find("[data-testid=add-piece]").exists()).toBe(true);
  expect(wrapper.find("[data-testid=delete-piece]").exists()).toBe(true);
});

test("«+ Pieza» adds a piece below the open one, with the title selected, and saves at once", async () => {
  const { wrapper, puts, editor } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 1);
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno", "Dos", "Nueva pieza", "Tres"]);
  const { from, to } = editor().state.selection;
  expect(editor().state.doc.textBetween(from, to)).toBe("Nueva pieza");
  expect(puts).toHaveLength(1);
  expect(puts[0].markdown).toContain("## 4 Nueva pieza");
  expect(puts[0].backup).toBeUndefined();
  expect(
    wrapper.findAll("[data-testid=outline-item]").map((item) => item.text()),
  ).toEqual(["Uno", "Dos", "Nueva pieza", "Tres"]);
});

test("the piece added can be renamed by typing and the number stays", async () => {
  const { wrapper, puts, editor } = await open();
  await startEditing(wrapper);
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  editor().view.dispatch(editor().state.tr.insertText("Cierre"));
  await vi.waitFor(() => expect(puts.length).toBeGreaterThan(1), {
    timeout: 3000,
  });
  expect(puts.at(-1)?.markdown).toContain("## 4 Cierre");
});

test("«Borrar pieza» asks first and says how many pieces link to it", async () => {
  const { wrapper, puts } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 1);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  const dialog = wrapper.get("[data-testid=confirm-dialog]");
  expect(dialog.text()).toContain("¿Borrar «Dos»?");
  expect(dialog.text()).toContain("Está enlazada desde 1 pieza.");
  expect(headings(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
  expect(puts).toHaveLength(0);
});

test("a piece nobody links to says so", async () => {
  const { wrapper } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 2);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  expect(wrapper.get("[data-testid=confirm-dialog]").text()).toContain(
    "Ninguna pieza la enlaza.",
  );
});

test("the focus starts on «Cancelar», and cancelling or pressing Esc changes nothing", async () => {
  const { wrapper, puts } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 1);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  expect(document.activeElement).toBe(
    wrapper.get("[data-testid=confirm-cancel]").element,
  );
  await wrapper.get("[data-testid=confirm-cancel]").trigger("click");
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  await wrapper.get("[data-testid=confirm-dialog]").trigger("keydown", {
    key: "Escape",
  });
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
  expect(headings(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
  expect(puts).toHaveLength(0);
});

test("accepting deletes the piece, opens the next one and saves with a forced backup", async () => {
  const { wrapper, puts } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 1);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  await wrapper.get("[data-testid=confirm-accept]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno", "Tres"]);
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
  expect(puts.at(-1)?.backup).toBe(true);
  expect(puts.at(-1)?.markdown).not.toContain("## 2");
  expect(
    wrapper.get("[data-testid=outline-item][aria-current=true]").text(),
  ).toBe("Tres");
});

test("deleting the last piece opens the previous one", async () => {
  const { wrapper } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 2);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  await wrapper.get("[data-testid=confirm-accept]").trigger("click");
  await flushPromises();
  expect(
    wrapper.get("[data-testid=outline-item][aria-current=true]").text(),
  ).toBe("Dos");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
});

test("deleting the first piece never shows «No encuentro esa pieza»", async () => {
  const { wrapper } = await open();
  await startEditing(wrapper);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  await wrapper.get("[data-testid=confirm-accept]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Dos", "Tres"]);
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
  expect(
    wrapper.get("[data-testid=outline-item][aria-current=true]").text(),
  ).toBe("Dos");
});

test("the only piece cannot be deleted and the message says why", async () => {
  const { wrapper, puts } = await open({ script: "## 1 Uno\n\ntexto\n" });
  await startEditing(wrapper);
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
  expect(wrapper.get("[data-testid=notice]").text()).toContain(
    "No se puede borrar la única pieza del guion.",
  );
  expect(headings(wrapper)).toEqual(["Uno"]);
  expect(puts).toHaveLength(0);
});

test("text typed just before deleting is saved first, without the forced backup", async () => {
  const { wrapper, puts, editor } = await open();
  await startEditing(wrapper);
  await openPiece(wrapper, 2);
  editor().view.dispatch(editor().state.tr.insertText("!", 4));
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  await wrapper.get("[data-testid=confirm-accept]").trigger("click");
  await flushPromises();
  expect(puts).toHaveLength(2);
  expect(puts[0].backup).toBeUndefined();
  expect(puts[0].markdown).toContain("## 1 Uno!");
  expect(puts[1].backup).toBe(true);
  expect(puts[1].markdown).not.toContain("## 3");
});

test("if the script cannot be saved first, nothing is deleted and the message says so", async () => {
  const { wrapper, editor } = await open({ fail: () => true });
  await startEditing(wrapper);
  await openPiece(wrapper, 2);
  editor().view.dispatch(editor().state.tr.insertText("!", 4));
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  await wrapper.get("[data-testid=confirm-accept]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno!", "Dos", "Tres"]);
  expect(wrapper.get("[data-testid=notice]").text()).toContain(
    "No se ha borrado nada",
  );
});

test("the piece buttons are disabled while the script is out of date", async () => {
  const puts = stubServer();
  const original = globalThis.fetch;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
    init?.method === "PUT"
      ? Promise.resolve({ ok: false, status: 409, json: async () => ({}) })
      : original(url, init),
  );
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  await startEditing(wrapper);
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  expect(wrapper.find("[data-testid=save-conflict]").exists()).toBe(true);
  expect(
    wrapper.get("[data-testid=add-piece]").attributes("disabled"),
  ).toBeDefined();
  expect(
    wrapper.get("[data-testid=delete-piece]").attributes("disabled"),
  ).toBeDefined();
  expect(puts).toHaveLength(0);
});

function placeCursor(editor: Editor, text: string, offset = 0) {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found === -1 && node.isText && node.text?.includes(text)) {
      found = pos + (node.text.indexOf(text) ?? 0) + offset;
    }
  });
  editor.view.dispatch(
    editor.state.tr.setSelection(TextSelection.create(editor.state.doc, found)),
  );
}

test("«+ Pieza» with the cursor at the start of a title adds the piece above that one", async () => {
  const { wrapper, puts, editor } = await open();
  await startEditing(wrapper);
  placeCursor(editor(), "Dos");
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno", "Nueva pieza", "Dos", "Tres"]);
  expect(puts[0].markdown.indexOf("## 4 Nueva pieza")).toBeLessThan(
    puts[0].markdown.indexOf("## 2 Dos"),
  );
});

test("opening a piece from the outline makes «+ Pieza» ignore the old cursor", async () => {
  const { wrapper, editor } = await open();
  await startEditing(wrapper);
  placeCursor(editor(), "Uno");
  await openPiece(wrapper, 2);
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno", "Dos", "Tres", "Nueva pieza"]);
});

test("the text before the first piece shows as «Introducción» in the outline and can be opened", async () => {
  const { wrapper } = await open({
    script: "Texto suelto.\n\n## 1 Uno\n\ntexto uno\n\n## 2 Dos\n\ntexto dos\n",
  });
  const items = () =>
    wrapper.findAll("[data-testid=outline-item]").map((item) => item.text());
  expect(items()).toEqual(["Introducción", "Uno", "Dos"]);
  await openPiece(wrapper, 2);
  const scroll = wrapper.get("[data-testid=script-scroll]").element;
  scroll.scrollTop = 120;
  await openPiece(wrapper, 0);
  expect(scroll.scrollTop).toBe(0);
  expect(
    wrapper.get("[data-testid=outline-item][aria-current=true]").text(),
  ).toBe("Introducción");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
});

test("«+ Pieza» with «Introducción» open adds the piece before the first one", async () => {
  const { wrapper, puts } = await open({
    script: "Texto suelto.\n\n## 1 Uno\n\ntexto uno\n",
  });
  await startEditing(wrapper);
  await openPiece(wrapper, 0);
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  expect(puts[0].markdown.indexOf("## 2 Nueva pieza")).toBeLessThan(
    puts[0].markdown.indexOf("## 1 Uno"),
  );
  expect(puts[0].markdown.indexOf("Texto suelto.")).toBeLessThan(
    puts[0].markdown.indexOf("## 2 Nueva pieza"),
  );
});

test("pressing «+ Pieza» twice in a row puts the second piece below the first", async () => {
  const { wrapper, editor } = await open();
  await startEditing(wrapper);
  placeCursor(editor(), "Uno", 3);
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  const title = editor().state.selection;
  expect(title.empty).toBe(false);
  const { doc, tr } = editor().state;
  editor().view.dispatch(
    tr.setSelection(TextSelection.create(doc, title.from)),
  );
  editor().view.dispatch(
    editor().state.tr.setSelection(
      TextSelection.create(doc, title.from, title.to),
    ),
  );
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  const ids = [
    ...editor()
      .getMarkdown()
      .matchAll(/^## (\d+)/gm),
  ].map((match) => match[1]);
  expect(ids).toEqual(["1", "4", "5", "2", "3"]);
});

function emptyTitleAndLeave(editor: Editor, title: string) {
  let from = -1;
  editor.state.doc.descendants((node, pos) => {
    if (
      from === -1 &&
      node.type.name === "heading" &&
      node.textContent === title
    ) {
      from = pos + 1;
    }
  });
  editor.view.dispatch(
    editor.state.tr.setSelection(
      TextSelection.create(editor.state.doc, from + title.length),
    ),
  );
  for (let at = from + title.length; at > from; at -= 1) {
    editor.view.dispatch(editor.state.tr.delete(at - 1, at));
  }
  placeCursor(editor, "Texto tres");
}

test("emptying the title of a linked piece asks before removing it, and nothing changes meanwhile", async () => {
  const { wrapper, editor } = await open();
  await startEditing(wrapper);
  emptyTitleAndLeave(editor(), "Dos");
  await flushPromises();
  const dialog = wrapper.get("[data-testid=confirm-dialog]");
  expect(dialog.text()).toContain("¿Quitar el título «Dos»?");
  expect(dialog.text()).toContain("1 pieza la enlaza");
  expect(
    editor()
      .getMarkdown()
      .match(/^## \d+/gm),
  ).toHaveLength(3);
});

test("cancelling gives the title back", async () => {
  const { wrapper, editor } = await open();
  await startEditing(wrapper);
  emptyTitleAndLeave(editor(), "Dos");
  await flushPromises();
  await wrapper.get("[data-testid=confirm-cancel]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
});

test("confirming merges the piece into the one above and saves with a dated backup", async () => {
  const { wrapper, editor, puts } = await open();
  await startEditing(wrapper);
  emptyTitleAndLeave(editor(), "Dos");
  await flushPromises();
  await wrapper.get("[data-testid=confirm-accept]").trigger("click");
  await flushPromises();
  expect(headings(wrapper)).toEqual(["Uno", "Tres"]);
  expect(puts.at(-1)?.backup).toBe(true);
  expect(puts.at(-1)?.markdown).toContain("Texto dos.");
});

test("a piece nobody links to is still merged without asking", async () => {
  const { wrapper, editor } = await open();
  await startEditing(wrapper);
  emptyTitleAndLeave(editor(), "Tres");
  await flushPromises();
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
  expect(headings(wrapper)).toEqual(["Uno", "Dos"]);
});

test("while the dialog is open the rest of the page is inert, Escape works from anywhere and the focus goes back to the button", async () => {
  const { wrapper } = await open();
  await startEditing(wrapper);
  const button = wrapper.get("[data-testid=delete-piece]")
    .element as HTMLElement;
  button.focus();
  await wrapper.get("[data-testid=delete-piece]").trigger("click");
  const outline = document.querySelector("nav");
  expect(
    outline?.closest("[inert]") ?? outline?.hasAttribute("inert"),
  ).toBeTruthy();
  document.body.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  await flushPromises();
  expect(wrapper.find("[data-testid=confirm-dialog]").exists()).toBe(false);
  expect(document.querySelector("[inert]")).toBeNull();
  expect(document.activeElement).toBe(button);
});

test("when the server does not answer, a clear message is shown and the piece buttons are disabled", async () => {
  const { wrapper, editor } = await open({ fail: () => true });
  await startEditing(wrapper);
  editor().view.dispatch(editor().state.tr.insertText("!", 4));
  await vi.waitFor(
    () => expect(wrapper.find("[data-testid=save-banner]").exists()).toBe(true),
    { timeout: 4000 },
  );
  expect(wrapper.get("[data-testid=save-banner]").text()).toContain(
    "el servidor no responde",
  );
  expect(
    wrapper.get("[data-testid=add-piece]").attributes("disabled"),
  ).toBeDefined();
  expect(
    wrapper.get("[data-testid=delete-piece]").attributes("disabled"),
  ).toBeDefined();
});
