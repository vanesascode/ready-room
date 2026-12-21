import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "../ScriptDocument.vue";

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
