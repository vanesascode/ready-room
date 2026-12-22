import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "../editor/ScriptDocument.vue";

const SCRIPT = [
  "## 1 Uno",
  "",
  "Texto con palabra clave.",
  "",
  "## 2 Caché de consultas",
  "",
  "Otra pieza.",
  "",
  "## 10 Árbol de decisión",
  "",
  "Más texto.",
  "",
].join("\n");

const PIECES = [
  { id: "1", title: "Uno" },
  { id: "2", title: "Caché de consultas" },
  { id: "10", title: "Árbol de decisión" },
];

function stubServer(markdown: string, pieces = PIECES) {
  const puts: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === "PUT") {
        puts.push(
          (JSON.parse(init.body as string) as { markdown: string }).markdown,
        );
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () =>
          url.startsWith("/api/health")
            ? { status: "ok" }
            : init?.method === "PUT"
              ? { revision: "r1", pieces, guardadoEn: "2026-12-22T10:00:00Z" }
              : { markdown, pieces, revision: "r0" },
      });
    }),
  );
  return puts;
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(markdown = SCRIPT, pieces = PIECES) {
  const puts = stubServer(markdown, pieces);
  window.history.replaceState({}, "", "/");
  Element.prototype.scrollIntoView = vi.fn();
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  const editor = () =>
    (wrapper.findComponent(ScriptDocument).vm as unknown as { editor: Editor })
      .editor;
  return { wrapper, editor, puts };
}

function positionOf(editor: Editor, text: string): number {
  let at = -1;
  editor.state.doc.descendants((node, pos) => {
    if (at === -1 && node.isText && node.text?.includes(text)) {
      at = pos + node.text.indexOf(text);
    }
  });
  return at;
}

async function selectBetween(editor: Editor, from: number, to: number) {
  editor.view.dispatch(
    editor.state.tr.setSelection(
      TextSelection.create(editor.state.doc, from, to),
    ),
  );
  await flushPromises();
}

async function select(editor: Editor, text: string) {
  const from = positionOf(editor, text);
  await selectBetween(editor, from, from + text.length);
}

async function pressInEditor(editor: Editor, key: string) {
  editor.view.dom.dispatchEvent(
    new KeyboardEvent("keydown", { key, ctrlKey: true, bubbles: true }),
  );
  await flushPromises();
}

const options = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll("[data-testid=piece-option]").map((option) => option.text());

afterEach(() => {
  vi.useRealTimers();
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("«Enlazar» is off with no selected text and says why", async () => {
  const { wrapper } = await open();
  const button = wrapper.get("[data-testid=link]");
  expect(button.text()).toBe("Enlazar");
  expect(button.attributes("disabled")).toBeDefined();
  expect(button.attributes("title")).toBe(
    "Selecciona el texto que quieres enlazar",
  );
});

test("«Enlazar» lists the other pieces, the search narrows them and Enter links the words", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  const button = wrapper.get("[data-testid=link]");
  expect(button.attributes("title")).toBe("Enlazar a una pieza (Ctrl+K)");

  await button.trigger("click");
  expect(button.attributes("aria-expanded")).toBe("true");
  expect(options(wrapper)).toEqual(["Caché de consultas", "Árbol de decisión"]);
  const search = wrapper.get("[data-testid=piece-picker-search]");
  expect(document.activeElement).toBe(search.element);

  await search.setValue("ARBOL");
  expect(options(wrapper)).toEqual(["Árbol de decisión"]);
  await search.trigger("keydown", { key: "Enter" });

  expect(editor().getMarkdown()).toContain("Texto con [palabra](#10) clave.");
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(false);
});

test("nothing is highlighted on open, Enter then does nothing, the arrow keys move through the list and a click also links", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=link]").trigger("click");
  const search = wrapper.get("[data-testid=piece-picker-search]");
  const selected = () =>
    wrapper
      .findAll("[data-testid=piece-option]")
      .map((option) => option.attributes("aria-selected"));
  expect(selected()).toEqual(["false", "false"]);
  await search.trigger("keydown", { key: "Enter" });
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(true);
  await search.trigger("keydown", { key: "ArrowDown" });
  await search.trigger("keydown", { key: "ArrowDown" });
  expect(selected()).toEqual(["false", "true"]);
  await wrapper.findAll("[data-testid=piece-option]")[0].trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con [palabra](#2) clave.");
});

test("a search with no match says so", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=link]").trigger("click");
  await wrapper.get("[data-testid=piece-picker-search]").setValue("zzz");
  expect(wrapper.get("[data-testid=piece-picker-empty]").text()).toBe(
    "Ninguna pieza con «zzz»",
  );
});

test("Escape closes the list without changing anything and goes back to the text", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=link]").trigger("click");
  await wrapper
    .get("[data-testid=piece-picker-search]")
    .trigger("keydown", { key: "Escape" });
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(false);
  expect(editor().getMarkdown()).toBe(SCRIPT.trimEnd());
  await vi.waitFor(() => expect(editor().isFocused).toBe(true));
});

test("a click outside or on «Enlazar» again closes the list without changing anything", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  const button = wrapper.get("[data-testid=link]");
  await button.trigger("click");
  document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  await flushPromises();
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(false);

  await button.trigger("click");
  await button.trigger("click");
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(false);
  expect(editor().getMarkdown()).toBe(SCRIPT.trimEnd());
});

test("Ctrl+K opens the list as the button does", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  await pressInEditor(editor(), "k");
  expect(options(wrapper)).toEqual(["Caché de consultas", "Árbol de decisión"]);
});

test("a piece title cannot be linked and says why", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "Uno");
  expect(wrapper.get("[data-testid=link]").attributes("title")).toBe(
    "Los títulos no se enlazan",
  );
  expect(
    wrapper.get("[data-testid=link]").attributes("disabled"),
  ).toBeDefined();
});

test("a selection across two pieces is refused with a message, also with Ctrl+K", async () => {
  const { wrapper, editor } = await open();
  await selectBetween(
    editor(),
    positionOf(editor(), "palabra"),
    positionOf(editor(), "Otra") + 4,
  );
  const reason =
    "El texto seleccionado está en dos piezas: enlaza dentro de una";
  expect(wrapper.get("[data-testid=link]").attributes("title")).toBe(reason);
  await pressInEditor(editor(), "k");
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(false);
  expect(wrapper.text()).toContain(reason);
});

test("with no other piece the list says there is nothing to link to", async () => {
  const { wrapper, editor } = await open(
    "## 1 Uno\n\nTexto con palabra clave.\n",
    [{ id: "1", title: "Uno" }],
  );
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=link]").trigger("click");
  expect(wrapper.get("[data-testid=piece-picker-empty]").text()).toBe(
    "No hay piezas a las que enlazar",
  );
});

test("A17: the link is saved as [words](#ID), reopens linked and after take-off opens the piece", async () => {
  const { wrapper, editor, puts } = await open();
  vi.useFakeTimers();
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=link]").trigger("click");
  await wrapper.get("[data-testid=piece-picker-search]").setValue("árbol");
  await wrapper
    .get("[data-testid=piece-picker-search]")
    .trigger("keydown", { key: "Enter" });
  await vi.advanceTimersByTimeAsync(1000);
  vi.useRealTimers();
  expect(puts).toHaveLength(1);
  expect(puts[0]).toContain("Texto con [palabra](#10) clave.");

  wrapper.unmount();
  mounted.splice(0);
  const reopened = await open(puts[0]);
  expect(reopened.wrapper.get(".tiptap a[href='#10']").text()).toBe("palabra");
  await reopened.wrapper.get("[data-testid=interview-start]").trigger("click");
  await reopened.wrapper.get(".tiptap a[href='#10']").trigger("click");
  expect(
    reopened.wrapper
      .findAll("[data-testid=outline-item][aria-current=true]")
      .map((item) => item.text()),
  ).toEqual(["Árbol de decisión"]);
  expect(reopened.wrapper.find("[data-testid=piece-not-found]").exists()).toBe(
    false,
  );
});

test("«Enlazar» is hidden after take-off and Ctrl+K does nothing", async () => {
  const { wrapper, editor } = await open();
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(wrapper.find("[data-testid=link]").exists()).toBe(false);
  await pressInEditor(editor(), "k");
  expect(wrapper.find("[data-testid=piece-picker]").exists()).toBe(false);
  expect(wrapper.text()).not.toContain("Selecciona el texto");
});

const LINKED = SCRIPT.replace("palabra", "[palabra](#10)");

async function openLinkMenu() {
  const opened = await open(LINKED);
  const inside = positionOf(opened.editor(), "palabra") + 2;
  await selectBetween(opened.editor(), inside, inside);
  await opened.wrapper.get(".tiptap a[href='#10']").trigger("click");
  return opened;
}

test("clicking a link while editing opens its menu, naming the piece by its title", async () => {
  const { wrapper } = await openLinkMenu();
  expect(
    wrapper
      .get("[data-testid=link-menu]")
      .findAll("[role=menuitem]")
      .map((item) => item.text()),
  ).toEqual(["Ir a «Árbol de decisión»", "Cambiar destino", "Quitar enlace"]);
});

test("«Ir a» opens the linked piece and closes the menu", async () => {
  const { wrapper } = await openLinkMenu();
  await wrapper.get("[data-testid=link-go]").trigger("click");
  expect(
    wrapper
      .findAll("[data-testid=outline-item][aria-current=true]")
      .map((item) => item.text()),
  ).toEqual(["Árbol de decisión"]);
  expect(wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
});

test("«Cambiar destino» opens the list to replace the link and the new piece is saved", async () => {
  const { wrapper, editor } = await openLinkMenu();
  await wrapper.get("[data-testid=link-change]").trigger("click");
  expect(wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
  expect(wrapper.get("[data-testid=piece-picker-replace]").text()).toBe(
    "Reemplazar enlace",
  );
  await wrapper.get("[data-testid=piece-picker-search]").setValue("caché");
  await wrapper
    .get("[data-testid=piece-picker-search]")
    .trigger("keydown", { key: "Enter" });
  expect(editor().getMarkdown()).toContain("Texto con [palabra](#2) clave.");
});

test("«Quitar enlace» removes the link and keeps the words", async () => {
  const { wrapper, editor } = await openLinkMenu();
  await wrapper.get("[data-testid=link-remove]").trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con palabra clave.");
  expect(wrapper.find(".tiptap a").exists()).toBe(false);
  expect(wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
});

test("Escape, a click outside or typing closes the link menu without changes", async () => {
  const first = await openLinkMenu();
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await flushPromises();
  expect(first.wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());

  const second = await openLinkMenu();
  document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  await flushPromises();
  expect(second.wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());

  const third = await openLinkMenu();
  const end = third.editor().state.doc.content.size - 1;
  third.editor().view.dispatch(third.editor().state.tr.insertText("!", end));
  await flushPromises();
  expect(third.wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
  expect(third.editor().getMarkdown()).toContain("[palabra](#10)");
});

test("after take-off a click on a link opens the piece and shows no menu", async () => {
  const { wrapper } = await open(LINKED);
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  await wrapper.get(".tiptap a[href='#10']").trigger("click");
  expect(wrapper.find("[data-testid=link-menu]").exists()).toBe(false);
  expect(
    wrapper
      .findAll("[data-testid=outline-item][aria-current=true]")
      .map((item) => item.text()),
  ).toEqual(["Árbol de decisión"]);
});

test("selecting linked words and pressing «Enlazar» offers to replace the link", async () => {
  const { wrapper, editor } = await open(LINKED);
  await select(editor(), "palabra");
  await wrapper.get("[data-testid=link]").trigger("click");
  expect(wrapper.get("[data-testid=piece-picker-replace]").text()).toBe(
    "Reemplazar enlace",
  );
  await wrapper.findAll("[data-testid=piece-option]")[0].trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con [palabra](#2) clave.");
});
