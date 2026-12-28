import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vitest";
import { ref } from "vue";

import App from "../App.vue";
import type { AiStatus } from "./ai";
import { useAi } from "./useAi";

const base: AiStatus = {
  enabled: true,
  allowed_by_config: true,
  spent_eur: 1.2,
  warning_eur: 5,
  limit_eur: 10,
  state: "normal",
};

const mounted: ReturnType<typeof mount>[] = [];

function stubServer(
  initial: Partial<AiStatus> = {},
  options: { save?: "ok" | "off-unsaved" | "fails"; reads?: boolean } = {},
) {
  const server = {
    status: { ...base, ...initial },
    reads: options.reads ?? true,
    puts: [] as unknown[],
    error: { code: "event_log", detail: "eventos.jsonl is not valid (line 3)" },
  };
  const reply = (status: number, body: unknown) => ({
    ok: status < 300,
    status,
    json: async () => body,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/gasto") {
        return server.reads
          ? reply(200, { ...server.status })
          : reply(500, server.error);
      }
      if (url === "/api/ia") {
        const body = JSON.parse(init?.body as string) as { enabled: boolean };
        server.puts.push(body);
        if (options.save !== "fails") {
          server.status.enabled = body.enabled;
        }
        return options.save
          ? reply(500, { code: "event_log" })
          : reply(200, { ...server.status });
      }
      if (url === "/api/health") {
        return reply(200, { status: "ok" });
      }
      return reply(200, {
        markdown: "## 1 Uno\n\nTexto.\n",
        pieces: [{ id: "1", title: "Uno" }],
        revision: "r0",
      });
    }),
  );
  return server;
}

async function open() {
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return wrapper;
}

type Wrapper = Awaited<ReturnType<typeof open>>;

const aiSwitch = (wrapper: Wrapper) => wrapper.get("[data-testid=ai-switch]");
const spend = (wrapper: Wrapper) => wrapper.get("[data-testid=ai-spend]");

async function press(wrapper: Wrapper) {
  await aiSwitch(wrapper).trigger("click");
  await flushPromises();
}

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("the spend of the month is always visible", async () => {
  stubServer();
  const wrapper = await open();
  expect(spend(wrapper).text()).toBe("1,20 €");
  expect(spend(wrapper).attributes("title")).toContain("1,20 € de 10,00 €");
});

test.each([
  ["warning", 5, "5,00 € · cerca del límite"],
  ["blocked", 10, "10,00 € · límite alcanzado"],
] as const)(
  "the %s state is said with words",
  async (state, spent_eur, text) => {
    stubServer({ state, spent_eur });
    expect(spend(await open()).text()).toBe(text);
  },
);

test("one click turns the AI off and another turns it on", async () => {
  const server = stubServer();
  const wrapper = await open();
  expect(aiSwitch(wrapper).attributes("aria-checked")).toBe("true");
  await press(wrapper);
  expect(aiSwitch(wrapper).text()).toBe("IA OFF");
  expect(aiSwitch(wrapper).attributes("aria-checked")).toBe("false");
  await press(wrapper);
  expect(aiSwitch(wrapper).text()).toBe("IA ON");
  expect(server.puts).toEqual([{ enabled: false }, { enabled: true }]);
});

test("if the change fails, the button does not change and it is said", async () => {
  stubServer({}, { save: "fails" });
  const wrapper = await open();
  await press(wrapper);
  expect(aiSwitch(wrapper).text()).toBe("IA ON");
  expect(wrapper.text()).toContain("No se ha podido confirmar");
});

test("if it is off but could not be saved, it says it may come back", async () => {
  stubServer({}, { save: "off-unsaved" });
  const wrapper = await open();
  await press(wrapper);
  expect(aiSwitch(wrapper).text()).toBe("IA OFF");
  expect(wrapper.text()).toContain("no se ha podido guardar");
});

test("if the config turns it off, the button explains how to turn it on", async () => {
  const server = stubServer({ enabled: false, allowed_by_config: false });
  const wrapper = await open();
  await press(wrapper);
  expect(server.puts).toEqual([]);
  expect(wrapper.text()).toContain("config.json");
});

test("without data it says so and offers to try again", async () => {
  const server = stubServer({}, { reads: false });
  const wrapper = await open();
  expect(wrapper.find("[data-testid=ai-switch]").exists()).toBe(false);
  server.reads = true;
  await wrapper.get("[data-testid=ai-retry]").trigger("click");
  await flushPromises();
  expect(spend(wrapper).text()).toBe("1,20 €");
});

test("a damaged file is named, with the place of the fault", async () => {
  const server = stubServer({}, { reads: false });
  server.error = {
    code: "config_not_valid",
    detail: "config.json is not valid JSON (line 5, column 23)",
  };
  const wrapper = await open();
  await wrapper.get("[data-testid=ai-retry]").trigger("click");
  await flushPromises();
  expect(wrapper.text()).toContain("hay un problema con config.json");
  expect(wrapper.text()).toContain("line 5, column 23");
});

test("if the config turns it off with the page open, it says so", async () => {
  const server = stubServer({ enabled: false }, { save: "fails" });
  const wrapper = await open();
  server.status.allowed_by_config = false;
  await press(wrapper);
  expect(wrapper.text()).toContain("apagada en config.json");
});

test("the interview mode hides it", async () => {
  stubServer();
  const wrapper = await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(wrapper.find("[data-testid=ai-strip]").exists()).toBe(false);
});

test("a change that works removes the warning of the one that failed", async () => {
  const options: Parameters<typeof stubServer>[1] = { save: "off-unsaved" };
  stubServer({}, options);
  const wrapper = await open();
  await press(wrapper);
  expect(wrapper.text()).toContain("no se ha podido guardar");
  options.save = undefined;
  await press(wrapper);
  expect(aiSwitch(wrapper).text()).toBe("IA ON");
  expect(wrapper.text()).not.toContain("no se ha podido guardar");
});

test("a change that works keeps the notices of other parts", async () => {
  stubServer();
  const notice = ref<string | null>("Otro aviso");
  let ai!: ReturnType<typeof useAi>;
  mounted.push(
    mount({
      setup() {
        ai = useAi(notice);
        return () => null;
      },
    }),
  );
  await flushPromises();
  await ai.retryAi();
  await ai.toggleAi();
  expect(ai.aiStatus.value?.enabled).toBe(false);
  expect(notice.value).toBe("Otro aviso");
});
