import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import { SAVE_DELAY_MS } from "../api/save";
import ScriptDocument from "../editor/ScriptDocument.vue";
import { openInterview } from "../interviews/openInterview";
import type { ContextName } from "./contextTexts";

vi.mock("../interviews/openInterview", () => ({ openInterview: vi.fn() }));

const mounted: ReturnType<typeof mount>[] = [];

function stubServer() {
  const server = {
    script: "## 1 Uno\n\nTexto.\n",
    texts: { contexto: "", cv: "Mi CV", oferta: "" } as Record<string, string>,
    putStatus: 200,
    getStatus: 200,
    puts: [] as { name: string; revision: string; text: string }[],
  };
  const reply = (status: number, body: unknown) => ({
    ok: status < 300,
    status,
    json: async () => body,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const name = url.split("/")[4];
      if (url === "/api/health") {
        return reply(200, { status: "ok" });
      }
      if (url === "/api/entrevistas") {
        return reply(200, { interviews: ["demo", "otra"] });
      }
      if (name === "guion") {
        return reply(200, {
          markdown: server.script,
          pieces: [{ id: "1", title: "Uno" }],
          revision: "g0",
        });
      }
      if (init?.method === "PUT") {
        if (server.putStatus === 200) {
          const body = JSON.parse(String(init.body));
          server.puts.push({ name, ...body });
          server.texts[name] = body.text;
        }
        return reply(server.putStatus, { revision: `r${server.puts.length}` });
      }
      return reply(server.getStatus, {
        text: server.texts[name],
        revision: "r0",
      });
    }),
  );
  return server;
}

async function openApp() {
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return wrapper;
}

type Wrapper = Awaited<ReturnType<typeof openApp>>;

async function click(wrapper: Wrapper, testId: string) {
  await wrapper.get(`[data-testid=${testId}]`).trigger("click");
  await flushPromises();
}

async function openContext() {
  const wrapper = await openApp();
  await click(wrapper, "open-context");
  return wrapper;
}

const area = (wrapper: Wrapper, name: ContextName) =>
  wrapper.get<HTMLTextAreaElement>(`[data-testid=context-text-${name}]`);

const wait = () => vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("the button opens three tabs with what was saved", async () => {
  stubServer();
  const wrapper = await openContext();
  expect(wrapper.findAll("[role=tab]").map((tab) => tab.text())).toEqual([
    "Contexto",
    "CV",
    "Oferta",
  ]);
  await click(wrapper, "context-tab-cv");
  expect(area(wrapper, "cv").element.value).toBe("Mi CV");
  expect(area(wrapper, "cv").isVisible()).toBe(true);
  expect(area(wrapper, "contexto").isVisible()).toBe(false);
});

test("pasting saves by itself in its own text and says so", async () => {
  const server = stubServer();
  const wrapper = await openContext();
  await area(wrapper, "contexto").setValue("Empresa");
  await wait();
  await click(wrapper, "context-tab-oferta");
  await area(wrapper, "oferta").setValue("Puesto");
  await wait();
  expect(server.puts).toEqual([
    { name: "contexto", revision: "r0", text: "Empresa" },
    { name: "oferta", revision: "r0", text: "Puesto" },
  ]);
  expect(wrapper.get("[data-testid=context-save-status]").text()).toBe(
    "Guardado",
  );
});

test("changing tab or going back at once loses nothing", async () => {
  const server = stubServer();
  const wrapper = await openContext();
  await area(wrapper, "contexto").setValue("Empresa");
  await click(wrapper, "context-tab-cv");
  await area(wrapper, "cv").setValue("CV nuevo");
  await click(wrapper, "context-close");
  await wait();
  expect(server.texts).toMatchObject({ contexto: "Empresa", cv: "CV nuevo" });
  await click(wrapper, "open-context");
  expect(area(wrapper, "contexto").element.value).toBe("Empresa");
  expect(area(wrapper, "cv").element.value).toBe("CV nuevo");
});

test("the script keeps its unsaved text and is saved while the tabs are open", async () => {
  stubServer();
  const wrapper = await openApp();
  const { editor } = wrapper.findComponent(ScriptDocument).vm as unknown as {
    editor: Editor;
  };
  editor.commands.insertContentAt(editor.state.doc.content.size - 1, " Más");
  await click(wrapper, "open-context");
  await wait();
  await click(wrapper, "context-close");
  expect(editor.getText()).toContain("Texto. Más");
  expect(wrapper.get("[data-testid=save-status]").text()).toBe("Guardado");
});

test("if saving fails it warns, also back in the script, keeps the text and saves later", async () => {
  const server = stubServer();
  server.putStatus = 500;
  const wrapper = await openContext();
  await area(wrapper, "cv").setValue("CV nuevo");
  await wait();
  await click(wrapper, "context-close");
  const warning = "[data-testid=context-unsaved-cv]";
  expect(wrapper.get(warning).text()).toContain("No se puede guardar «CV»");
  server.putStatus = 200;
  await wrapper.get(`${warning} button`).trigger("click");
  await flushPromises();
  expect(wrapper.find(warning).exists()).toBe(false);
  expect(server.texts.cv).toBe("CV nuevo");
});

test("a text that changed in another tab is not overwritten", async () => {
  const server = stubServer();
  server.putStatus = 409;
  const wrapper = await openContext();
  await area(wrapper, "cv").setValue("viejo");
  await wait();
  expect(wrapper.get("[data-testid=context-unsaved-cv]").text()).toContain(
    "cambió en otra pestaña",
  );
  expect(area(wrapper, "cv").element.value).toBe("viejo");
  expect(server.texts.cv).toBe("Mi CV");
});

test("a text that could not be loaded cannot be written until it loads", async () => {
  const server = stubServer();
  server.getStatus = 500;
  const wrapper = await openContext();
  expect(wrapper.find("[data-testid=context-text-cv]").exists()).toBe(false);
  expect(wrapper.get("[data-testid=context-load-error-cv]").text()).toContain(
    "cv.md está guardado en UTF-8",
  );
  server.getStatus = 200;
  await wrapper
    .get("[data-testid=context-load-error-cv] button")
    .trigger("click");
  await flushPromises();
  expect(area(wrapper, "cv").element.value).toBe("Mi CV");
});

test.each([
  [200, 1],
  [500, 0],
])(
  "switching script with an unsaved text: server %i, switches %i times",
  async (status, times) => {
    const server = stubServer();
    server.putStatus = status;
    const wrapper = await openContext();
    await area(wrapper, "oferta").setValue("Puesto");
    await click(wrapper, "interview-title");
    await wrapper.findAll("[data-testid=interview-option]")[1].trigger("click");
    await flushPromises();
    expect(openInterview).toHaveBeenCalledTimes(times);
    expect(server.texts.oferta).toBe(times ? "Puesto" : "");
    expect(wrapper.find("[data-testid=notice]").exists()).toBe(!times);
  },
);

test("leaving the page with an unsaved text asks first", async () => {
  stubServer();
  const wrapper = await openContext();
  const leave = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(leave()).toBe(false);
  await area(wrapper, "cv").setValue("CV nuevo");
  expect(leave()).toBe(true);
  await wait();
  expect(leave()).toBe(false);
});

test("a script that is still empty also lets you open the tabs", async () => {
  const server = stubServer();
  server.script = "";
  const wrapper = await openContext();
  await area(wrapper, "oferta").setValue("Puesto");
  await wait();
  await click(wrapper, "context-close");
  expect(server.texts.oferta).toBe("Puesto");
  expect(document.activeElement?.textContent?.trim()).toBe("Contexto");
});

test("opening again while the texts are still loading does not ask twice", async () => {
  stubServer();
  const answers: (() => void)[] = [];
  const reply = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, init) => {
    if (String(url).endsWith("/cv")) {
      await new Promise<void>((resolve) => answers.push(resolve));
    }
    return reply(url, init);
  });
  const wrapper = await openContext();
  await click(wrapper, "context-close");
  await click(wrapper, "open-context");
  expect(answers).toHaveLength(1);
  answers[0]();
  await flushPromises();
  expect(area(wrapper, "cv").element.value).toBe("Mi CV");
});

test("switching script after a conflict says to copy and reload, not to wait", async () => {
  const server = stubServer();
  server.putStatus = 409;
  const wrapper = await openContext();
  await area(wrapper, "cv").setValue("viejo");
  await click(wrapper, "interview-title");
  await wrapper.findAll("[data-testid=interview-option]")[1].trigger("click");
  await flushPromises();
  expect(openInterview).not.toHaveBeenCalled();
  const notice = wrapper.get("[data-testid=notice]").text();
  expect(notice).toContain("recarga la página");
  expect(notice).not.toContain("Guardado");
});

test("the arrows move between tabs and take-off closes them", async () => {
  stubServer();
  const wrapper = await openContext();
  await wrapper
    .get("[data-testid=context-tab-contexto]")
    .trigger("keydown", { key: "ArrowLeft" });
  expect(document.activeElement?.textContent?.trim()).toBe("Oferta");
  await click(wrapper, "interview-start");
  expect(wrapper.find("[data-testid=context]").exists()).toBe(false);
  expect(wrapper.find("[data-testid=interview-end]").exists()).toBe(true);
});
