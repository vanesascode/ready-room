import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";

function stubServer(markdown: string) {
  const fetchMock = vi.fn((url: string) =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: async () =>
        url.startsWith("/api/health")
          ? { status: "ok" }
          : {
              markdown,
              pieces: [{ id: "1", title: "Uno" }],
              revision: "r1",
            },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(markdown = "## 1 Uno\n\ntexto\n") {
  const fetchMock = stubServer(markdown);
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return { wrapper, fetchMock };
}

const editable = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get(".tiptap").attributes("contenteditable");

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("the script opens in reading mode and the button offers to edit", async () => {
  const { wrapper } = await open();
  const mode = wrapper.get("[data-testid=mode]");
  expect(mode.text()).toBe("Editar");
  expect(mode.attributes("aria-pressed")).toBe("false");
  expect(editable(wrapper)).toBe("false");
});

test("the mode button switches between editing and reading", async () => {
  const { wrapper } = await open();
  const mode = wrapper.get("[data-testid=mode]");
  await mode.trigger("click");
  expect(mode.text()).toBe("Leer");
  expect(mode.attributes("aria-pressed")).toBe("true");
  expect(editable(wrapper)).toBe("true");
  await mode.trigger("click");
  expect(mode.text()).toBe("Editar");
  expect(editable(wrapper)).toBe("false");
});

test("changing mode without typing sends nothing to the server", async () => {
  const { wrapper, fetchMock } = await open();
  const mode = wrapper.get("[data-testid=mode]");
  await mode.trigger("click");
  await mode.trigger("click");
  await flushPromises();
  const writes = fetchMock.mock.calls.filter(
    (call) => (call as unknown[])[1] !== undefined,
  );
  expect(writes).toEqual([]);
});

test("clicking a link while editing does not jump to the piece", async () => {
  const { wrapper } = await open("## 1 Uno\n\nVer [otra](#99)\n");
  const link = wrapper.get(".tiptap a");
  await link.trigger("click");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(true);
  await wrapper.get("[data-testid=piece-not-found-close]").trigger("click");
  await wrapper.get("[data-testid=mode]").trigger("click");
  await wrapper.get(".tiptap a").trigger("click");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
});
