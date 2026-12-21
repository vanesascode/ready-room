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

test("the script opens ready to edit, with no button to switch modes", async () => {
  const { wrapper } = await open();
  expect(editable(wrapper)).toBe("true");
  expect(wrapper.find("[data-testid=mode]").exists()).toBe(false);
});

test("taking off makes the text read-only and landing makes it editable again", async () => {
  const { wrapper } = await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(editable(wrapper)).toBe("false");
  await wrapper.get("[data-testid=interview-end]").trigger("click");
  expect(editable(wrapper)).toBe("true");
});

test("taking off and landing without typing sends nothing to the server", async () => {
  const { wrapper, fetchMock } = await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  await wrapper.get("[data-testid=interview-end]").trigger("click");
  await flushPromises();
  const writes = fetchMock.mock.calls.filter(
    (call) => (call as unknown[])[1] !== undefined,
  );
  expect(writes).toEqual([]);
});

test("clicking a link while editing does not jump to the piece, and after take-off it does", async () => {
  const { wrapper } = await open("## 1 Uno\n\nVer [otra](#99)\n");
  await wrapper.get(".tiptap a").trigger("click");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  await wrapper.get(".tiptap a").trigger("click");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(true);
});

type PieceEditor = {
  commands: {
    insertContent: (
      content: string,
      options: { contentType: string },
    ) => boolean;
  };
  state: { tr: { insertText: (text: string, from: number) => unknown } };
  view: { dispatch: (transaction: unknown) => void };
};

const pieceEditor = (wrapper: ReturnType<typeof mount>) =>
  (wrapper.get(".tiptap").element as unknown as { editor: PieceEditor }).editor;

async function tryToPastePiece(wrapper: ReturnType<typeof mount>) {
  pieceEditor(wrapper).commands.insertContent("## 7 Pegada\n\ntexto", {
    contentType: "markdown",
  });
  await flushPromises();
}

test("pasting a piece says why it is not allowed, and the next valid edit clears the message", async () => {
  const { wrapper } = await open();
  await tryToPastePiece(wrapper);
  expect(wrapper.get("[data-testid=edit-rejected]").text()).toContain(
    "No puedes empezar una línea así",
  );
  expect(wrapper.findAll(".tiptap h2")).toHaveLength(1);
  const editor = pieceEditor(wrapper);
  editor.view.dispatch(editor.state.tr.insertText("!", 4));
  await flushPromises();
  expect(wrapper.find("[data-testid=edit-rejected]").exists()).toBe(false);
});

test("the message of a rejected edit has a button to close it", async () => {
  const { wrapper } = await open();
  await tryToPastePiece(wrapper);
  await wrapper.get("[data-testid=edit-rejected-close]").trigger("click");
  expect(wrapper.find("[data-testid=edit-rejected]").exists()).toBe(false);
});
