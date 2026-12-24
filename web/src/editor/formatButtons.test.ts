import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "./ScriptDocument.vue";

const SCRIPT = "## 1 Uno\n\nTexto con palabra clave.\n";

function stubServer(markdown: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: async () =>
          url.startsWith("/api/health")
            ? { status: "ok" }
            : { markdown, pieces: [{ id: "1", title: "Uno" }], revision: "r0" },
      }),
    ),
  );
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(markdown = SCRIPT) {
  stubServer(markdown);
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  const editor = () =>
    (wrapper.findComponent(ScriptDocument).vm as unknown as { editor: Editor })
      .editor;
  return { wrapper, editor };
}

function select(editor: Editor, text: string) {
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

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("the underline button is there while editing and hidden after take-off", async () => {
  const { wrapper } = await open();
  expect(wrapper.find("[data-testid=underline]").exists()).toBe(true);
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(wrapper.find("[data-testid=underline]").exists()).toBe(false);
});

test("the underline button underlines the selected words and they are saved as <u>", async () => {
  const { wrapper, editor } = await open();
  select(editor(), "palabra");
  await flushPromises();
  await wrapper.get("[data-testid=underline]").trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con <u>palabra</u> clave.");
  expect(
    wrapper.get("[data-testid=underline]").attributes("aria-pressed"),
  ).toBe("true");
});

test("Ctrl+U underlines the same way as the button", async () => {
  const { editor } = await open();
  select(editor(), "clave");
  editor().view.dom.dispatchEvent(
    new KeyboardEvent("keydown", { key: "u", ctrlKey: true, bubbles: true }),
  );
  expect(editor().getMarkdown()).toContain("<u>clave</u>");
});

test("an underlined word opens underlined and is saved unchanged", async () => {
  const { wrapper, editor } = await open(
    "## 1 Uno\n\nTexto con <u>palabra</u> clave.\n",
  );
  expect(wrapper.get(".tiptap u").text()).toBe("palabra");
  expect(editor().getMarkdown()).toContain("Texto con <u>palabra</u> clave.");
});

test("the button shows when the cursor is on underlined text and removes it", async () => {
  const { wrapper, editor } = await open(
    "## 1 Uno\n\nTexto con <u>palabra</u> clave.\n",
  );
  select(editor(), "palabra");
  await flushPromises();
  const button = wrapper.get("[data-testid=underline]");
  expect(button.attributes("aria-pressed")).toBe("true");
  await button.trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con palabra clave.");
  expect(button.attributes("aria-pressed")).toBe("false");
});

test("a piece title cannot be underlined", async () => {
  const { wrapper, editor } = await open();
  select(editor(), "Uno");
  await flushPromises();
  const button = wrapper.get("[data-testid=underline]");
  expect(button.attributes("disabled")).toBeDefined();
  expect(button.attributes("title")).toBe("Los títulos no se subrayan");
  expect(editor().commands.toggleUnderline()).toBe(false);
  select(editor(), "palabra");
  await flushPromises();
  expect(button.attributes("disabled")).toBeUndefined();
  expect(button.attributes("title")).toBe("Subrayar (Ctrl+U)");
  expect(editor().getMarkdown()).toContain("## 1 Uno\n");
});

test("the highlight button is there while editing and hidden after take-off", async () => {
  const { wrapper } = await open();
  expect(wrapper.find("[data-testid=highlight]").exists()).toBe(true);
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(wrapper.find("[data-testid=highlight]").exists()).toBe(false);
});

test("the highlight button highlights the selected words and they are saved as ==", async () => {
  const { wrapper, editor } = await open();
  select(editor(), "palabra");
  await flushPromises();
  await wrapper.get("[data-testid=highlight]").trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con ==palabra== clave.");
  expect(wrapper.get(".tiptap mark").text()).toBe("palabra");
  expect(
    wrapper.get("[data-testid=highlight]").attributes("aria-pressed"),
  ).toBe("true");
});

test("Ctrl+Shift+H highlights the same way as the button", async () => {
  const { editor } = await open();
  select(editor(), "clave");
  editor().view.dom.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "h",
      ctrlKey: true,
      shiftKey: true,
      bubbles: true,
    }),
  );
  expect(editor().getMarkdown()).toContain("==clave==");
});

test("a highlighted word opens highlighted, is saved unchanged and the button removes it", async () => {
  const { wrapper, editor } = await open(
    "## 1 Uno\n\nTexto con ==palabra== clave.\n",
  );
  expect(wrapper.get(".tiptap mark").text()).toBe("palabra");
  expect(editor().getMarkdown()).toContain("Texto con ==palabra== clave.");
  select(editor(), "palabra");
  await flushPromises();
  const button = wrapper.get("[data-testid=highlight]");
  expect(button.attributes("aria-pressed")).toBe("true");
  await button.trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con palabra clave.");
  expect(button.attributes("aria-pressed")).toBe("false");
});

test.each([["italic", "Texto con *palabra* clave."]])(
  "the %s button formats the selected words, is saved as Markdown and removes it",
  async (testId, saved) => {
    const { wrapper, editor } = await open();
    select(editor(), "palabra");
    await flushPromises();
    const button = wrapper.get(`[data-testid=${testId}]`);
    await button.trigger("click");
    expect(editor().getMarkdown()).toContain(saved);
    expect(button.attributes("aria-pressed")).toBe("true");
    await button.trigger("click");
    expect(editor().getMarkdown()).toContain("Texto con palabra clave.");
    expect(button.attributes("aria-pressed")).toBe("false");
  },
);

test.each([
  ["bullet-list", "- Texto con palabra clave."],
  ["blockquote", "> Texto con palabra clave."],
])(
  "the %s button turns the paragraph into it, is saved as Markdown and undoes it",
  async (testId, saved) => {
    const { wrapper, editor } = await open();
    select(editor(), "palabra");
    await flushPromises();
    const button = wrapper.get(`[data-testid=${testId}]`);
    await button.trigger("click");
    expect(editor().getMarkdown()).toContain(saved);
    expect(button.attributes("aria-pressed")).toBe("true");
    await button.trigger("click");
    expect(editor().getMarkdown()).toContain("\nTexto con palabra clave.");
    expect(button.attributes("aria-pressed")).toBe("false");
  },
);

test.each([
  ["bullet-list", "Los títulos no pueden ser una lista"],
  ["blockquote", "Los títulos no pueden ser una cita"],
])("a piece title cannot become a %s and says why", async (testId, reason) => {
  const { wrapper, editor } = await open();
  select(editor(), "Uno");
  await flushPromises();
  const button = wrapper.get(`[data-testid=${testId}]`);
  expect(button.attributes("disabled")).toBeDefined();
  expect(button.attributes("title")).toBe(reason);
  expect(editor().getMarkdown()).toContain("## 1 Uno\n\nTexto");
});

test.each(["italic", "bullet-list", "blockquote"])(
  "the %s button has its name for screen readers and is hidden after take-off",
  async (testId) => {
    const { wrapper } = await open();
    expect(
      wrapper.get(`[data-testid=${testId}]`).attributes("aria-label"),
    ).not.toBe("");
    await wrapper.get("[data-testid=interview-start]").trigger("click");
    expect(wrapper.find(`[data-testid=${testId}]`).exists()).toBe(false);
  },
);

test("there is no bold button, but Ctrl+B still makes bold text", async () => {
  const { wrapper, editor } = await open();
  expect(wrapper.find("[data-testid=bold]").exists()).toBe(false);
  select(editor(), "clave");
  editor().view.dom.dispatchEvent(
    new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true }),
  );
  expect(editor().getMarkdown()).toContain("**clave**");
});

test("the icon buttons keep their name", async () => {
  const { wrapper } = await open();
  const names = ["highlight", "link", "delete-piece"].map((testId) =>
    wrapper.get(`[data-testid=${testId}]`).text(),
  );
  expect(names).toEqual(["Resaltar", "Enlazar", "Borrar pieza"]);
});

test("«Resaltar» highlights in blue and opens the colours; another colour changes it and closes them", async () => {
  const { wrapper, editor } = await open();
  select(editor(), "palabra");
  await flushPromises();
  await wrapper.get("[data-testid=highlight]").trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con ==palabra== clave.");
  const menu = wrapper.get("[data-testid=highlight-colors]");
  expect(
    menu
      .findAll("[role=menuitem]")
      .map((item) => item.attributes("aria-label")),
  ).toEqual(["Azul", "Rosa", "Lila", "Amarillo", "Naranja"]);
  await wrapper.get("[data-testid=highlight-pink]").trigger("click");
  expect(editor().getMarkdown()).toContain(
    'Texto con <mark data-color="pink">palabra</mark> clave.',
  );
  expect(wrapper.find("[data-testid=highlight-colors]").exists()).toBe(false);
});

test("going on writing without choosing closes the colours and leaves it blue", async () => {
  const { wrapper, editor } = await open();
  select(editor(), "palabra");
  await flushPromises();
  await wrapper.get("[data-testid=highlight]").trigger("click");
  expect(wrapper.find("[data-testid=highlight-colors]").exists()).toBe(true);
  const end = editor().state.doc.content.size - 1;
  editor().view.dispatch(editor().state.tr.insertText(" más", end));
  await flushPromises();
  expect(wrapper.find("[data-testid=highlight-colors]").exists()).toBe(false);
  expect(editor().getMarkdown()).toContain("Texto con ==palabra== clave. más");
});

test("Escape closes the colours", async () => {
  const { wrapper, editor } = await open();
  select(editor(), "palabra");
  await flushPromises();
  await wrapper.get("[data-testid=highlight]").trigger("click");
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await flushPromises();
  expect(wrapper.find("[data-testid=highlight-colors]").exists()).toBe(false);
});

test("«Resaltar» on highlighted words of any colour removes it without opening the colours", async () => {
  const { wrapper, editor } = await open(
    '## 1 Uno\n\nTexto con <mark data-color="lilac">palabra</mark> clave.\n',
  );
  select(editor(), "palabra");
  await flushPromises();
  await wrapper.get("[data-testid=highlight]").trigger("click");
  expect(editor().getMarkdown()).toContain("Texto con palabra clave.");
  expect(wrapper.find("[data-testid=highlight-colors]").exists()).toBe(false);
});
