import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import ScriptDocument from "../editor/ScriptDocument.vue";
import { openInterview } from "./openInterview";

vi.mock("./openInterview", () => ({ openInterview: vi.fn() }));

const mounted: ReturnType<typeof mount>[] = [];

function stubServer(names: string[], options = { saves: true, lists: true }) {
  const reply = (status: number, body: unknown) => ({
    ok: status < 300,
    status,
    json: async () => body,
  });
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/health") {
      return reply(200, { status: "ok" });
    }
    if (url === "/api/entrevistas") {
      return options.lists
        ? reply(200, { interviews: names })
        : reply(500, { detail: "boom" });
    }
    if (init?.method === "PUT") {
      return options.saves
        ? reply(200, { revision: "r1", pieces: [{ id: "1", title: "Uno" }] })
        : reply(500, { detail: "boom" });
    }
    if (!names.includes(url.split("/")[3])) {
      return reply(404, { detail: "Interview not found" });
    }
    return reply(200, {
      markdown: "## 1 Uno\n\nTexto.\n",
      pieces: [{ id: "1", title: "Uno" }],
      revision: "r0",
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function open(search = "") {
  window.history.replaceState({}, "", `/${search}`);
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return wrapper;
}

type Wrapper = Awaited<ReturnType<typeof open>>;

const title = (wrapper: Wrapper) =>
  wrapper.get("[data-testid=interview-title]");
const options = (wrapper: Wrapper) =>
  wrapper.findAll("[data-testid=interview-option]");

async function openList(wrapper: Wrapper) {
  await title(wrapper).trigger("click");
  await flushPromises();
}

function write(wrapper: Wrapper) {
  const { editor } = wrapper.findComponent(ScriptDocument).vm as unknown as {
    editor: Editor;
  };
  editor.commands.insertContentAt(
    editor.state.doc.content.size - 1,
    " Palabra",
  );
}

beforeEach(() => localStorage.clear());

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/");
});

test("the first time it opens the first interview of the list", async () => {
  stubServer(["backend", "softskills"]);
  expect(title(await open()).text()).toBe("backend");
});

test("without an address it opens the last interview that was opened", async () => {
  stubServer(["backend", "softskills"]);
  await open("?entrevista=softskills");
  expect(title(await open()).text()).toBe("softskills");
});

test("if the last interview was renamed, it opens the first of the list", async () => {
  localStorage.setItem("lastInterview", "demo");
  stubServer(["backend", "softskills"]);
  const wrapper = await open();
  expect(title(wrapper).text()).toBe("backend");
  expect(wrapper.find("[data-testid=script-document]").exists()).toBe(true);
});

test("an address that does not exist is not remembered and the title still offers the others", async () => {
  stubServer(["backend", "softskills"]);
  const wrapper = await open("?entrevista=nope");
  expect(wrapper.get("[data-testid=script-state]").text()).toContain("«nope»");
  await openList(wrapper);
  await options(wrapper)[1].trigger("click");
  expect(openInterview).toHaveBeenCalledWith("softskills");
  expect(title(await open()).text()).toBe("backend");
});

test("without interviews it says how to create one", async () => {
  stubServer([]);
  const wrapper = await open();
  expect(wrapper.get("[data-testid=script-state]").text()).toContain(
    "Aún no hay guiones",
  );
});

test("clicking the title lists the interviews and marks the open one", async () => {
  stubServer(["backend", "softskills"]);
  const wrapper = await open();
  expect(options(wrapper)).toHaveLength(0);
  await openList(wrapper);
  expect(options(wrapper).map((option) => option.text())).toEqual([
    "backend",
    "softskills",
  ]);
  expect(options(wrapper)[0].attributes("aria-current")).toBe("true");
  expect(options(wrapper)[1].attributes("aria-current")).toBeUndefined();
});

test("choosing the open interview only closes the list", async () => {
  stubServer(["backend", "softskills"]);
  const wrapper = await open();
  await openList(wrapper);
  await options(wrapper)[0].trigger("click");
  expect(options(wrapper)).toHaveLength(0);
  expect(openInterview).not.toHaveBeenCalled();
});

test("the arrows and Enter choose an interview", async () => {
  stubServer(["backend", "softskills"]);
  const wrapper = await open();
  await openList(wrapper);
  await title(wrapper).trigger("keydown", { key: "ArrowDown" });
  await title(wrapper).trigger("keydown", { key: "Enter" });
  await flushPromises();
  expect(openInterview).toHaveBeenCalledWith("softskills");
});

test("only one option is highlighted, the one under the pointer", async () => {
  stubServer(["backend", "softskills"]);
  const wrapper = await open();
  await openList(wrapper);
  await options(wrapper)[1].trigger("mousemove");
  expect(
    options(wrapper).map((option) => option.attributes("aria-selected")),
  ).toEqual(["false", "true"]);
});

test("Escape and a click outside close the list without switching", async () => {
  stubServer(["backend", "softskills"]);
  const wrapper = await open();
  await openList(wrapper);
  await title(wrapper).trigger("keydown", { key: "Escape" });
  expect(options(wrapper)).toHaveLength(0);
  await openList(wrapper);
  document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  await flushPromises();
  expect(options(wrapper)).toHaveLength(0);
  expect(openInterview).not.toHaveBeenCalled();
});

test("unsaved text is saved in its own interview before switching", async () => {
  const fetchMock = stubServer(["backend", "softskills"]);
  const wrapper = await open();
  write(wrapper);
  await openList(wrapper);
  vi.mocked(openInterview).mockImplementation(() => {
    const saved = fetchMock.mock.calls.find(
      ([, init]) => init?.method === "PUT",
    );
    expect(saved?.[0]).toBe("/api/entrevistas/backend/guion");
    expect(String(saved?.[1]?.body)).toContain("Palabra");
  });
  await options(wrapper)[1].trigger("click");
  await flushPromises();
  expect(openInterview).toHaveBeenCalledTimes(1);
});

test("if saving fails it stays in the interview, keeps the text and says so", async () => {
  stubServer(["backend", "softskills"], { saves: false, lists: true });
  const wrapper = await open();
  write(wrapper);
  await openList(wrapper);
  await options(wrapper)[1].trigger("click");
  await flushPromises();
  expect(openInterview).not.toHaveBeenCalled();
  expect(wrapper.get("[data-testid=notice]").text()).toContain(
    "sigues en «backend»",
  );
  expect(wrapper.get("[data-testid=script-document]").text()).toContain(
    "Palabra",
  );
});

test("if the list cannot be loaded it says so", async () => {
  stubServer(["backend"], { saves: true, lists: false });
  const wrapper = await open("?entrevista=backend");
  await openList(wrapper);
  expect(wrapper.get("[data-testid=notice]").text()).toContain(
    "No se puede cargar la lista de guiones",
  );
});
