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
      markdown: "## 1 Uno\n\n## 2 Dos\n",
      pieces: [
        { id: "1", title: "Uno" },
        { id: "2", title: "Dos" },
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

async function openInInterview() {
  const wrapper = await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  return wrapper;
}

const scriptText = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get("[data-testid=script-state]").text();

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

test("shows nothing about the server when its health is ok", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(wrapper.find("[data-testid=server-status]").exists()).toBe(false);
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

test("loads the demo interview by default and shows its outline and text", async () => {
  const fetchMock = stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(fetchMock).toHaveBeenCalledWith("/api/entrevistas/demo/guion");
  expect(
    wrapper.findAll("[data-testid=outline-item]").map((link) => link.text()),
  ).toEqual(["Uno", "Dos"]);
  const headings = wrapper.findAll(
    "[data-testid=script-document] [data-piece]",
  );
  expect(headings.map((heading) => heading.attributes("id"))).toEqual([
    "piece-1",
    "piece-2",
  ]);
  expect(wrapper.find("[data-testid=script-state]").exists()).toBe(false);
});

test("after take-off the document cannot be edited", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const wrapper = await openInInterview();
  expect(
    wrapper
      .get("[data-testid=script-document] [contenteditable]")
      .attributes("contenteditable"),
  ).toBe("false");
});

test("clicking a piece in the outline scrolls the document to it", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const wrapper = await open();
  await wrapper.findAll("[data-testid=outline-item]")[1].trigger("click");
  expect(scroll).toHaveBeenCalledTimes(1);
  expect(scroll.mock.contexts[0]).toBe(wrapper.get("#piece-2").element);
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
  expect(wrapper.get("[data-testid=script-document]").text()).toContain(
    "Solo texto, sin piezas.",
  );
});

function repeatedIds(): Reply {
  return {
    status: 200,
    body: {
      markdown: "## 1 Uno\n\n## 12 Dos\n\n## 1 Otra vez\n",
      pieces: [
        { id: "1", title: "Uno" },
        { id: "12", title: "Dos" },
        { id: "1", title: "Otra vez" },
      ],
    },
  };
}

test("repeated piece IDs show a warning that names them", async () => {
  stubServer(HEALTH_OK, repeatedIds());
  const wrapper = await open();
  const warning = wrapper.get("[data-testid=duplicate-ids]");
  expect(warning.attributes("role")).toBe("alert");
  expect(warning.text()).toContain("1");
  expect(warning.text()).not.toContain("12");
});

test("repeated IDs still show every pill and only one target per ID", async () => {
  stubServer(HEALTH_OK, repeatedIds());
  const wrapper = await open();
  expect(
    wrapper.findAll("[data-testid=outline-item]").map((link) => link.text()),
  ).toEqual(["Uno", "Dos", "Otra vez"]);
  expect(wrapper.findAll("#piece-1")).toHaveLength(1);
});

test("unique piece IDs show no warning", async () => {
  stubServer(HEALTH_OK, twoPieces());
  const wrapper = await open();
  expect(wrapper.find("[data-testid=duplicate-ids]").exists()).toBe(false);
});

function threePieces(first = "1"): Reply {
  const ids = first === "17" ? ["17", "18", "19"] : ["1", "2", "3"];
  return {
    status: 200,
    body: {
      markdown: ids.map((id) => `## ${id} Pieza ${id}\n\nTexto.\n`).join("\n"),
      pieces: ids.map((id) => ({ id, title: `Pieza ${id}` })),
    },
  };
}

const activePills = (wrapper: ReturnType<typeof mount>) =>
  wrapper
    .findAll("[data-testid=outline-item][aria-current=true]")
    .map((link) => link.text());

test("the first piece is active when the script opens", async () => {
  stubServer(HEALTH_OK, threePieces());
  expect(activePills(await open())).toEqual(["Pieza 1"]);
});

test("a script that starts at 17 opens with 17 active", async () => {
  stubServer(HEALTH_OK, threePieces("17"));
  expect(activePills(await open())).toEqual(["Pieza 17"]);
});

test("scrolling marks as active the last piece that reached the top", async () => {
  stubServer(HEALTH_OK, threePieces());
  const wrapper = await open();
  const tops = { text: 100, "piece-1": -300, "piece-2": 95, "piece-3": 400 };
  const place = (element: Element, top: number) => {
    element.getBoundingClientRect = () => ({ top }) as DOMRect;
  };
  place(wrapper.get("[data-testid=script-scroll]").element, tops.text);
  place(wrapper.get("#piece-1").element, tops["piece-1"]);
  place(wrapper.get("#piece-2").element, tops["piece-2"]);
  place(wrapper.get("#piece-3").element, tops["piece-3"]);
  await wrapper.get("[data-testid=script-scroll]").trigger("scroll");
  expect(activePills(wrapper)).toEqual(["Pieza 2"]);
});

test("clicking a piece makes it active and shows how long opening took", async () => {
  stubServer(HEALTH_OK, threePieces());
  Element.prototype.scrollIntoView = vi.fn();
  const wrapper = await open();
  expect(wrapper.find("[data-testid=open-time]").exists()).toBe(false);
  await wrapper.findAll("[data-testid=outline-item]")[2].trigger("click");
  expect(activePills(wrapper)).toEqual(["Pieza 3"]);
  await vi.waitFor(() =>
    expect(wrapper.get("[data-testid=open-time]").text()).toMatch(
      /^Última apertura de pieza: \d+ ms \(máximo 300\)$/,
    ),
  );
});

test("the header shows the name of the open interview", async () => {
  stubServer(HEALTH_OK, twoPieces());
  expect((await open()).get("h1").text()).toBe("demo");
  expect((await open("?entrevista=mi-prueba")).get("h1").text()).toBe(
    "mi-prueba",
  );
});

test("the header shows the requested name even if the interview does not exist", async () => {
  stubServer(HEALTH_OK, {
    status: 404,
    body: { detail: "Interview not found" },
  });
  const wrapper = await open("?entrevista=nope");
  expect(wrapper.get("h1").text()).toBe("nope");
  expect(wrapper.get("h1").attributes("title")).toBe("nope");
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
  expect(wrapper.get("h1").text()).toBe("demo");
});

function searchable(): Reply {
  return {
    status: 200,
    body: {
      markdown: [
        "## 1 Introducción\n\nSoy ingeniera de software.\n",
        "## 2 Kafka en producción\n\nMigré el sistema de colas.\n",
        "## 3 Liderazgo\n\nDirigí un equipo de cinco personas.\n",
      ].join("\n"),
      pieces: [
        { id: "1", title: "Introducción" },
        { id: "2", title: "Kafka en producción" },
        { id: "3", title: "Liderazgo" },
      ],
    },
  };
}

async function type(wrapper: ReturnType<typeof mount>, text: string) {
  await wrapper.get("[data-testid=search]").setValue(text);
  await vi.advanceTimersByTimeAsync(150);
}

const pills = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll("[data-testid=outline-item]").map((link) => link.text());

async function openWithTimers() {
  vi.useFakeTimers();
  stubServer(HEALTH_OK, searchable());
  Element.prototype.scrollIntoView = vi.fn();
  return open();
}

afterEach(() => {
  vi.useRealTimers();
});

test("searching narrows the outline to the pieces that match, in the text by default", async () => {
  const wrapper = await openWithTimers();
  expect(
    (wrapper.get("[data-testid=search-body]").element as HTMLInputElement)
      .checked,
  ).toBe(true);
  await type(wrapper, "colas");
  expect(pills(wrapper)).toEqual(["Kafka en producción"]);
  await type(wrapper, "INGENIERA");
  expect(pills(wrapper)).toEqual(["Introducción"]);
  await type(wrapper, "migre");
  expect(pills(wrapper)).toEqual(["Kafka en producción"]);
});

test("spaces typed before the word are ignored", async () => {
  const wrapper = await openWithTimers();
  await type(wrapper, "   colas");
  expect(pills(wrapper)).toEqual(["Kafka en producción"]);
});

test("repeated spaces between words are ignored", async () => {
  const wrapper = await openWithTimers();
  await type(wrapper, "sistema   de  colas");
  expect(pills(wrapper)).toEqual(["Kafka en producción"]);
});

test("the checkbox limits the search to the outline titles", async () => {
  const wrapper = await openWithTimers();
  await wrapper.get("[data-testid=search-body]").setValue(false);
  await type(wrapper, "colas");
  expect(wrapper.get("[data-testid=no-results]").text()).toBe(
    "No hay piezas con «colas».",
  );
  await type(wrapper, "kafka");
  expect(pills(wrapper)).toEqual(["Kafka en producción"]);
  await wrapper.get("[data-testid=search-body]").setValue(true);
  await type(wrapper, "colas");
  expect(pills(wrapper)).toEqual(["Kafka en producción"]);
});

test("the outline waits for a pause in typing and then opens the first match", async () => {
  const wrapper = await openWithTimers();
  await wrapper.get("[data-testid=search]").setValue("de");
  await vi.advanceTimersByTimeAsync(100);
  expect(pills(wrapper)).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(50);
  expect(pills(wrapper)).toEqual([
    "Introducción",
    "Kafka en producción",
    "Liderazgo",
  ]);
  await type(wrapper, "lider");
  expect(activePills(wrapper)).toEqual(["Liderazgo"]);
  expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
});

test("a search without results says so and leaves the view where it was", async () => {
  const wrapper = await openWithTimers();
  await type(wrapper, "lider");
  await type(wrapper, "zzz");
  expect(wrapper.get("[data-testid=no-results]").text()).toBe(
    "No hay piezas con «zzz».",
  );
  expect(wrapper.findAll("[data-testid=outline-item]")).toHaveLength(0);
  expect(wrapper.find("[data-testid=script-document]").exists()).toBe(true);
  await type(wrapper, "");
  expect(wrapper.find("[data-testid=no-results]").exists()).toBe(false);
  expect(pills(wrapper)).toHaveLength(3);
  expect(activePills(wrapper)).toEqual(["Liderazgo"]);
});

test("clearing the search leaves the document where it was", async () => {
  const wrapper = await openWithTimers();
  const scroll = Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>;
  await type(wrapper, "lider");
  expect(scroll).toHaveBeenCalledTimes(1);
  await type(wrapper, "");
  expect(scroll).toHaveBeenCalledTimes(1);
  expect(pills(wrapper)).toHaveLength(3);
  expect(activePills(wrapper)).toEqual(["Liderazgo"]);
});

test("shows how long the last search took", async () => {
  const wrapper = await openWithTimers();
  expect(wrapper.find("[data-testid=search-time]").exists()).toBe(false);
  await type(wrapper, "lider");
  await vi.advanceTimersByTimeAsync(50);
  expect(wrapper.get("[data-testid=search-time]").text()).toMatch(
    /^Última búsqueda: \d+ ms \(máximo 200\)$/,
  );
});

test("the search time does not include the typing pause", async () => {
  const wrapper = await openWithTimers();
  await type(wrapper, "lider");
  await vi.advanceTimersByTimeAsync(50);
  const text = wrapper.get("[data-testid=search-time]").text();
  expect(Number(/(\d+) ms/.exec(text)?.[1])).toBeLessThan(100);
});

test("toggling the checkbox keeps the piece the person chose", async () => {
  const wrapper = await openWithTimers();
  const scroll = Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>;
  await type(wrapper, "ion");
  expect(pills(wrapper)).toEqual(["Introducción", "Kafka en producción"]);
  await wrapper.findAll("[data-testid=outline-item]")[1].trigger("click");
  expect(activePills(wrapper)).toEqual(["Kafka en producción"]);
  const calls = scroll.mock.calls.length;
  await wrapper.get("[data-testid=search-body]").setValue(false);
  await wrapper.get("[data-testid=search-body]").setValue(true);
  await type(wrapper, "ion ");
  expect(activePills(wrapper)).toEqual(["Kafka en producción"]);
  expect(scroll).toHaveBeenCalledTimes(calls);
});

test("toggling the checkbox opens the first match when the chosen piece drops out", async () => {
  const wrapper = await openWithTimers();
  await type(wrapper, "e");
  expect(pills(wrapper)).toHaveLength(3);
  expect(activePills(wrapper)).toEqual(["Introducción"]);
  await wrapper.get("[data-testid=search-body]").setValue(false);
  expect(pills(wrapper)).toEqual(["Kafka en producción", "Liderazgo"]);
  expect(activePills(wrapper)).toEqual(["Kafka en producción"]);
});

test("closing the app with a search pending does not apply it", async () => {
  const wrapper = await openWithTimers();
  const scroll = Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>;
  await wrapper.get("[data-testid=search]").setValue("lider");
  wrapper.unmount();
  mounted.pop();
  await vi.advanceTimersByTimeAsync(300);
  expect(scroll).not.toHaveBeenCalled();
});

function linked(): Reply {
  return {
    status: 200,
    body: {
      markdown:
        "## 1 Uno\n\nVer [la dos](#2) y [una rota](#99).\n\n## 2 Dos\n\nTexto.\n",
      pieces: [
        { id: "1", title: "Uno" },
        { id: "2", title: "Dos" },
      ],
    },
  };
}

test("after take-off, a link to an existing piece opens it", async () => {
  stubServer(HEALTH_OK, linked());
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const wrapper = await openInInterview();
  await wrapper
    .get("[data-testid=script-document] [href='#2']")
    .trigger("click");
  expect(scroll.mock.contexts[0]).toBe(wrapper.get("#piece-2").element);
  expect(activePills(wrapper)).toEqual(["Dos"]);
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
});

test("after take-off, a link to a missing piece says so and leaves the view where it was", async () => {
  stubServer(HEALTH_OK, linked());
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const wrapper = await openInInterview();
  await wrapper
    .get("[data-testid=script-document] [href='#99']")
    .trigger("click");
  expect(wrapper.get("[data-testid=piece-not-found]").text()).toContain(
    "No encuentro esa pieza.",
  );
  expect(
    wrapper
      .get("[data-testid=script-scroll]")
      .find("[data-testid=piece-not-found]")
      .exists(),
  ).toBe(false);
  expect(scroll).not.toHaveBeenCalled();
  expect(activePills(wrapper)).toEqual(["Uno"]);
  await wrapper.findAll("[data-testid=outline-item]")[1].trigger("click");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
});

test("after take-off, the missing-piece notice can be closed", async () => {
  stubServer(HEALTH_OK, linked());
  Element.prototype.scrollIntoView = vi.fn();
  const wrapper = await openInInterview();
  await wrapper
    .get("[data-testid=script-document] [href='#99']")
    .trigger("click");
  await wrapper.get("[data-testid=piece-not-found-close]").trigger("click");
  expect(wrapper.find("[data-testid=piece-not-found]").exists()).toBe(false);
});
