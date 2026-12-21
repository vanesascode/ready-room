import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "../editor/ScriptDocument.vue";

const SCRIPT = "## 1 Uno\n\nTexto uno.\n\n## 2 Dos\n\nTexto dos.\n";

function stubServer(options: { failSaves?: boolean } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === "PUT") {
        return options.failSaves
          ? Promise.reject(new Error("down"))
          : Promise.resolve({
              ok: true,
              status: 200,
              json: async () => ({
                revision: "r1",
                pieces: [
                  { id: "1", title: "Uno" },
                  { id: "2", title: "Dos" },
                ],
                guardadoEn: "2026-12-20T10:00:00Z",
              }),
            });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () =>
          url.startsWith("/api/health")
            ? { status: "ok" }
            : {
                markdown: SCRIPT,
                pieces: [
                  { id: "1", title: "Uno" },
                  { id: "2", title: "Dos" },
                ],
                revision: "r0",
              },
      });
    }),
  );
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(options?: Parameters<typeof stubServer>[0]) {
  stubServer(options);
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  const editor = () =>
    (wrapper.findComponent(ScriptDocument).vm as unknown as { editor: Editor })
      .editor;
  return { wrapper, editor };
}

const has = (wrapper: ReturnType<typeof mount>, testId: string) =>
  wrapper.find(`[data-testid=${testId}]`).exists();

async function typeAndWaitForSave(
  wrapper: ReturnType<typeof mount>,
  editor: () => Editor,
) {
  vi.useFakeTimers();
  editor().commands.insertContent("más");
  await vi.advanceTimersByTimeAsync(1000);
}

afterEach(() => {
  vi.useRealTimers();
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("the take-off button hides everything the interview does not need", async () => {
  const { wrapper, editor } = await open();
  await typeAndWaitForSave(wrapper, editor);
  expect(has(wrapper, "save-status")).toBe(true);

  await wrapper.get("[data-testid=interview-start]").trigger("click");

  expect(has(wrapper, "top-bar")).toBe(false);
  expect(has(wrapper, "bottom-bar")).toBe(false);
  expect(has(wrapper, "read-aloud")).toBe(false);
  expect(has(wrapper, "save-status")).toBe(false);
  expect(has(wrapper, "interview-end")).toBe(true);
  expect(has(wrapper, "search")).toBe(true);
  expect(wrapper.findAll("[data-testid=outline-item]")).toHaveLength(2);
  expect(wrapper.get("[data-testid=script-document]").text()).toContain(
    "Texto dos.",
  );
});

test("taking off switches to reading and hides the editing buttons", async () => {
  const { wrapper } = await open();
  expect(wrapper.get(".tiptap").attributes("contenteditable")).toBe("true");

  await wrapper.get("[data-testid=interview-start]").trigger("click");

  expect(wrapper.get(".tiptap").attributes("contenteditable")).toBe("false");
  for (const testId of [
    "add-piece",
    "delete-piece",
    "underline",
    "highlight",
    "read-aloud",
  ]) {
    expect(has(wrapper, testId)).toBe(false);
  }
});

test("the landing button brings back the normal screen, ready to edit", async () => {
  const { wrapper } = await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");

  await wrapper.get("[data-testid=interview-end]").trigger("click");

  expect(has(wrapper, "top-bar")).toBe(true);
  expect(has(wrapper, "bottom-bar")).toBe(true);
  expect(has(wrapper, "interview-end")).toBe(false);
  expect(has(wrapper, "add-piece")).toBe(true);
  expect(wrapper.get(".tiptap").attributes("contenteditable")).toBe("true");
});

test("focus moves to the button that undoes the change, for keyboard use", async () => {
  const { wrapper } = await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  await flushPromises();
  expect(document.activeElement).toBe(
    wrapper.get("[data-testid=interview-end]").element,
  );

  await wrapper.get("[data-testid=interview-end]").trigger("click");
  await flushPromises();
  expect(document.activeElement).toBe(
    wrapper.get("[data-testid=interview-start]").element,
  );
});

test("the ship buttons have names for screen readers", async () => {
  const { wrapper } = await open();
  expect(
    wrapper.get("[data-testid=interview-start]").attributes("aria-label"),
  ).toBe("Modo entrevista");
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(
    wrapper.get("[data-testid=interview-end]").attributes("aria-label"),
  ).toBe("Salir del modo entrevista");
});

test("the timing lines of the outline are hidden during the interview", async () => {
  Element.prototype.scrollIntoView = vi.fn();
  const { wrapper } = await open();
  vi.useFakeTimers();
  await wrapper.findAll("[data-testid=outline-item]")[1].trigger("click");
  await vi.advanceTimersByTimeAsync(50);
  expect(has(wrapper, "open-time")).toBe(true);

  await wrapper.get("[data-testid=interview-start]").trigger("click");

  expect(has(wrapper, "open-time")).toBe(false);
});

test("a save error is still shown during the interview", async () => {
  const { wrapper, editor } = await open({ failSaves: true });
  await typeAndWaitForSave(wrapper, editor);

  await wrapper.get("[data-testid=interview-start]").trigger("click");

  expect(has(wrapper, "save-banner")).toBe(true);
});
