import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "../ScriptDocument.vue";

type Put = { revision: string; markdown: string; backup?: boolean };

const SCRIPT =
  "## 1 Uno\n\nVer [tres](#3).\n\n## 2 Dos\n\nTexto dos.\n\n## 3 Tres\n\nTexto tres.\n";

const piecesOf = (markdown: string) =>
  [...markdown.matchAll(/^## (\d+)(?: (.*))?$/gm)].map((match) => ({
    id: match[1],
    title: match[2] ?? "",
  }));

function stubServer(script: string, conflict = false) {
  const puts: Put[] = [];
  let count = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === "PUT") {
        const body = JSON.parse(init.body as string) as Put;
        if (conflict) {
          return Promise.resolve({
            ok: false,
            status: 409,
            json: async () => ({}),
          });
        }
        puts.push(body);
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
    }),
  );
  return puts;
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(script = SCRIPT, conflict = false) {
  const puts = stubServer(script, conflict);
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  const editor = () =>
    (wrapper.findComponent(ScriptDocument).vm as unknown as { editor: Editor })
      .editor;
  return { wrapper, puts, editor };
}

const items = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll("[data-testid=outline-item]");

const titles = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll(".tiptap h2").map((heading) => heading.text());

const dataTransfer = () => ({
  setData: vi.fn(),
  clearData: vi.fn(),
  getData: () => "",
  effectAllowed: "",
  dropEffect: "",
});

async function drag(
  wrapper: ReturnType<typeof mount>,
  from: number,
  to: number,
  where: "before" | "after",
) {
  await items(wrapper)[from].trigger("dragstart", {
    dataTransfer: dataTransfer(),
  });
  await items(wrapper)[to].trigger("dragover", {
    clientY: where === "before" ? -1 : 1,
    dataTransfer: dataTransfer(),
  });
  await items(wrapper)[to].trigger("drop", { dataTransfer: dataTransfer() });
  await flushPromises();
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("outline titles cannot be dragged while reading", async () => {
  const { wrapper } = await open();
  expect(items(wrapper)[0].attributes("draggable")).toBe("false");
});

test("while editing, outline titles can be dragged", async () => {
  const { wrapper } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  expect(items(wrapper).map((item) => item.attributes("draggable"))).toEqual([
    "true",
    "true",
    "true",
  ]);
});

test("dragging a title between two others moves the whole piece, keeps its number and saves at once", async () => {
  const { wrapper, puts } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await drag(wrapper, 2, 0, "before");
  expect(titles(wrapper)).toEqual(["Tres", "Uno", "Dos"]);
  expect(puts).toHaveLength(1);
  expect(puts[0].markdown).toContain("## 3 Tres\n\nTexto tres.\n\n## 1 Uno");
  expect(puts[0].markdown).toContain("[tres](#3)");
  expect(puts[0].backup).toBeUndefined();
  expect(items(wrapper).map((item) => item.text())).toEqual([
    "Tres",
    "Uno",
    "Dos",
  ]);
  expect(
    wrapper.get("[data-testid=outline-item][aria-current=true]").text(),
  ).toBe("Tres");
});

test("dropping on the lower half of an item puts the piece after it", async () => {
  const { wrapper } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await drag(wrapper, 0, 1, "after");
  expect(titles(wrapper)).toEqual(["Dos", "Uno", "Tres"]);
});

test("a drop line is shown on the item under the pointer while dragging, and goes away", async () => {
  const { wrapper } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await items(wrapper)[2].trigger("dragstart", {
    dataTransfer: dataTransfer(),
  });
  await items(wrapper)[0].trigger("dragover", { clientY: -1 });
  expect(items(wrapper)[0].attributes("data-drop")).toBe("before");
  await items(wrapper)[1].trigger("dragover", { clientY: 1 });
  expect(items(wrapper)[0].attributes("data-drop")).toBeUndefined();
  expect(items(wrapper)[1].attributes("data-drop")).toBe("after");
  await items(wrapper)[2].trigger("dragend");
  expect(items(wrapper)[1].attributes("data-drop")).toBeUndefined();
});

test("dropping a piece where it already is changes nothing and saves nothing", async () => {
  const { wrapper, puts } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await drag(wrapper, 1, 1, "before");
  await drag(wrapper, 1, 0, "after");
  expect(titles(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
  expect(puts).toHaveLength(0);
});

test("a move can be undone with Ctrl+Z", async () => {
  const { wrapper, editor } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await drag(wrapper, 2, 0, "before");
  editor().commands.undo();
  await flushPromises();
  expect(titles(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
});

test("Alt+ArrowUp and Alt+ArrowDown on a title move the piece one place and keep the focus on it", async () => {
  const { wrapper, puts } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  (items(wrapper)[2].element as HTMLElement).focus();
  await items(wrapper)[2].trigger("keydown", { key: "ArrowUp", altKey: true });
  await flushPromises();
  expect(titles(wrapper)).toEqual(["Uno", "Tres", "Dos"]);
  expect(puts).toHaveLength(1);
  expect(document.activeElement?.getAttribute("data-piece-id")).toBe("3");
  await items(wrapper)[1].trigger("keydown", {
    key: "ArrowDown",
    altKey: true,
  });
  await flushPromises();
  expect(titles(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
});

test("moving the first piece up or the last one down does nothing", async () => {
  const { wrapper, puts } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await items(wrapper)[0].trigger("keydown", { key: "ArrowUp", altKey: true });
  await items(wrapper)[2].trigger("keydown", {
    key: "ArrowDown",
    altKey: true,
  });
  await flushPromises();
  expect(titles(wrapper)).toEqual(["Uno", "Dos", "Tres"]);
  expect(puts).toHaveLength(0);
});

test("arrow keys without Alt do not move anything", async () => {
  const { wrapper, puts } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await items(wrapper)[2].trigger("keydown", { key: "ArrowUp" });
  expect(puts).toHaveLength(0);
});

test("with a search active, pieces cannot be dragged or moved with the keyboard", async () => {
  const { wrapper, puts } = await open();
  await wrapper.get("[data-testid=mode]").trigger("click");
  await wrapper.get("[data-testid=search]").setValue("t");
  await vi.waitFor(() =>
    expect(items(wrapper)[0].attributes("draggable")).toBe("false"),
  );
  await items(wrapper)[0].trigger("keydown", {
    key: "ArrowDown",
    altKey: true,
  });
  await flushPromises();
  expect(puts).toHaveLength(0);
});

test("«Introducción» cannot be dragged, and dropping on it puts the piece first", async () => {
  const { wrapper } = await open("Suelto.\n\n" + SCRIPT);
  await wrapper.get("[data-testid=mode]").trigger("click");
  expect(items(wrapper)[0].text()).toBe("Introducción");
  expect(items(wrapper)[0].attributes("draggable")).toBe("false");
  await drag(wrapper, 3, 0, "before");
  expect(titles(wrapper)).toEqual(["Tres", "Uno", "Dos"]);
  expect(wrapper.get(".tiptap").text().startsWith("Suelto.")).toBe(true);
});

test("while the script is out of date, pieces cannot be moved", async () => {
  const { wrapper } = await open(SCRIPT, true);
  await wrapper.get("[data-testid=mode]").trigger("click");
  await wrapper.get("[data-testid=add-piece]").trigger("click");
  await flushPromises();
  expect(wrapper.find("[data-testid=save-conflict]").exists()).toBe(true);
  expect(items(wrapper)[0].attributes("draggable")).toBe("false");
});
