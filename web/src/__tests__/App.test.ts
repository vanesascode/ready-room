import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";

type Reply = { status: number; body?: unknown } | Error;

function stubServer(health: Reply, script: Reply) {
  const reply = (value: Reply) =>
    value instanceof Error
      ? Promise.reject(value)
      : Promise.resolve({
          ok: value.status >= 200 && value.status < 300,
          status: value.status,
          json: async () => value.body,
        });
  const fetchMock = vi.fn((url: string) =>
    url.startsWith("/api/health") ? reply(health) : reply(script),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const HEALTH_OK: Reply = { status: 200, body: { status: "ok" } };

function twoPieces(): Reply {
  return {
    status: 200,
    body: {
      markdown: "## A1 Uno\n\n## A2 Dos\n",
      pieces: [
        { id: "A1", title: "Uno" },
        { id: "A2", title: "Dos" },
      ],
    },
  };
}

const mounted: ReturnType<typeof mount>[] = [];

async function open(search = "") {
  window.history.replaceState({}, "", `/${search}`);
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return wrapper;
}

const scriptText = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get("[data-testid=script-state]").text();

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

test("shows connected when the server health is ok", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(wrapper.get("[data-testid=server-status]").text()).toBe(
    "Servidor conectado",
  );
});

test("shows an error when the server is unreachable", async () => {
  stubServer(new Error("network"), new Error("network"));
  const wrapper = await open();
  expect(wrapper.get("[data-testid=server-status]").text()).toBe(
    "No se puede conectar con el servidor",
  );
});

test("shows loading while the script has not arrived", () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise(() => undefined)),
  );
  const wrapper = mount(App);
  expect(scriptText(wrapper)).toBe("Cargando guion…");
});

test("loads the example interview by default and shows its outline and text", async () => {
  const fetchMock = stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(fetchMock).toHaveBeenCalledWith("/api/entrevistas/ejemplo/guion");
  expect(wrapper.findAll(".outline a").map((link) => link.text())).toEqual([
    "Uno",
    "Dos",
  ]);
  const headings = wrapper.findAll(".script-document h2");
  expect(headings.map((heading) => heading.attributes("id"))).toEqual([
    "piece-A1",
    "piece-A2",
  ]);
  expect(wrapper.find("[data-testid=script-state]").exists()).toBe(false);
});

test("the document cannot be edited", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(
    wrapper.get(".script-document .tiptap").attributes("contenteditable"),
  ).toBe("false");
});

test("clicking a piece in the outline scrolls the document to it", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const wrapper = await open();
  await wrapper.findAll(".outline a")[1].trigger("click");
  expect(scroll).toHaveBeenCalledTimes(1);
  expect(scroll.mock.contexts[0]).toBe(wrapper.get("#piece-A2").element);
});

test("loads the interview named in the address", async () => {
  const fetchMock = stubServer(HEALTH_OK, twoPieces());
  await open("?entrevista=otra");
  expect(fetchMock).toHaveBeenCalledWith("/api/entrevistas/otra/guion");
});

test("a script without pieces shows the empty state", async () => {
  stubServer(HEALTH_OK, {
    status: 200,
    body: { markdown: "", pieces: [] },
  });
  const wrapper = await open();
  expect(scriptText(wrapper)).toBe("Aún no hay guion. Empieza a escribir.");
});

test("a script with text but no pieces still shows its text", async () => {
  stubServer(HEALTH_OK, {
    status: 200,
    body: { markdown: "Solo texto, sin piezas.\n", pieces: [] },
  });
  const wrapper = await open();
  expect(wrapper.find("[data-testid=script-state]").exists()).toBe(false);
  expect(wrapper.get(".script-document").text()).toContain(
    "Solo texto, sin piezas.",
  );
});

function repeatedIds(): Reply {
  return {
    status: 200,
    body: {
      markdown: "## A1 Uno\n\n## B2 Dos\n\n## A1 Otra vez\n",
      pieces: [
        { id: "A1", title: "Uno" },
        { id: "B2", title: "Dos" },
        { id: "A1", title: "Otra vez" },
      ],
    },
  };
}

test("repeated piece IDs show a warning that names them", async () => {
  stubServer(HEALTH_OK, repeatedIds());
  const wrapper = await open();
  const warning = wrapper.get("[data-testid=duplicate-ids]");
  expect(warning.attributes("role")).toBe("alert");
  expect(warning.text()).toContain("A1");
  expect(warning.text()).not.toContain("B2");
});

test("repeated IDs still show every pill and only one target per ID", async () => {
  stubServer(HEALTH_OK, repeatedIds());
  const wrapper = await open();
  expect(wrapper.findAll(".outline a").map((link) => link.text())).toEqual([
    "Uno",
    "Dos",
    "Otra vez",
  ]);
  expect(wrapper.findAll("#piece-A1")).toHaveLength(1);
});

test("unique piece IDs show no warning", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(wrapper.find("[data-testid=duplicate-ids]").exists()).toBe(false);
});

test("an unknown interview says so and how to create the example", async () => {
  stubServer(HEALTH_OK, {
    status: 404,
    body: { detail: "Interview not found" },
  });
  const wrapper = await open("?entrevista=nope");
  expect(scriptText(wrapper)).toContain("No existe la entrevista «nope»");
  expect(scriptText(wrapper)).toContain("npm run seed:example");
});

test("a server error on the script shows an error and keeps the page up", async () => {
  stubServer(HEALTH_OK, { status: 500, body: { detail: "boom" } });
  const wrapper = await open();
  expect(scriptText(wrapper)).toBe("No se puede cargar el guion");
  expect(wrapper.get("[data-testid=script-state]").attributes("role")).toBe(
    "status",
  );
  expect(wrapper.get("h1").text()).toBe("Bitácora de la capitana");
});
