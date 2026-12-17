import { flushPromises, mount } from "@vue/test-utils";
import type { Editor } from "@tiptap/core";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import { addPiece } from "../pieceOps";
import ScriptDocument from "../ScriptDocument.vue";

type Put = { revision: string; markdown: string };

function stubServer(
  putReply: () => { status: number; body?: unknown } | Error,
) {
  const puts: Put[] = [];
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      puts.push(JSON.parse(init.body as string) as Put);
      const reply = putReply();
      return reply instanceof Error
        ? Promise.reject(reply)
        : Promise.resolve({
            ok: reply.status >= 200 && reply.status < 300,
            status: reply.status,
            json: async () => reply.body,
          });
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () =>
        url.startsWith("/api/health")
          ? { status: "ok" }
          : {
              markdown: "## 1 Uno\n\ntexto\n",
              pieces: [{ id: "1", title: "Uno" }],
              revision: "r0",
            },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return puts;
}

const saved = (revision: string) => ({
  status: 200,
  body: {
    revision,
    pieces: [
      { id: "1", title: "Uno" },
      { id: "2", title: "Nueva" },
    ],
    guardadoEn: "2026-12-15T10:00:00Z",
  },
});

const mounted: ReturnType<typeof mount>[] = [];

async function openEditing() {
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  await wrapper.get("[data-testid=mode]").trigger("click");
  vi.useFakeTimers();
  const editor = (
    wrapper.findComponent(ScriptDocument).vm as unknown as { editor: Editor }
  ).editor;
  return { wrapper, editor };
}

const status = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find("[data-testid=save-status]");

afterEach(() => {
  vi.useRealTimers();
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
});

test("nothing is shown or sent until the text changes", async () => {
  const puts = stubServer(() => saved("r1"));
  const { wrapper } = await openEditing();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(status(wrapper).exists()).toBe(false);
  expect(puts).toEqual([]);
});

test("typing is saved one second later and the outline follows", async () => {
  const puts = stubServer(() => saved("r1"));
  const { wrapper, editor } = await openEditing();
  editor.view.dispatch(addPiece(editor.state, "1", "Nueva").transaction);
  await vi.advanceTimersByTimeAsync(0);
  expect(status(wrapper).text()).toBe("Guardando…");
  await vi.advanceTimersByTimeAsync(1000);
  expect(puts).toHaveLength(1);
  expect(puts[0].revision).toBe("r0");
  expect(puts[0].markdown).toContain("## 2 Nueva");
  expect(status(wrapper).text()).toBe("Guardado");
  expect(wrapper.findAll("nav a, nav button").length).toBe(2);
});

test("a failed save keeps the text, says so and retries until it works", async () => {
  let failing = true;
  const puts = stubServer(() => (failing ? new Error("down") : saved("r1")));
  const { wrapper, editor } = await openEditing();
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.insertContent("importante");
  await vi.advanceTimersByTimeAsync(1000);
  expect(status(wrapper).text()).toBe("No se pudo guardar");
  expect(editor.getMarkdown()).toContain("importante");
  failing = false;
  await vi.advanceTimersByTimeAsync(1000);
  expect(status(wrapper).text()).toBe("Guardado");
  expect(puts).toHaveLength(2);
  expect(puts.at(-1)?.markdown).toContain("importante");
});

test("an old revision is reported and the text stays on screen", async () => {
  const puts = stubServer(() => ({ status: 409 }));
  const { wrapper, editor } = await openEditing();
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.insertContent("mi texto");
  await vi.advanceTimersByTimeAsync(1000);
  expect(status(wrapper).text()).toBe("Guion desactualizado");
  expect(editor.getMarkdown()).toContain("mi texto");
  await vi.advanceTimersByTimeAsync(60_000);
  expect(puts).toHaveLength(1);
});

test("the error banner offers to retry now", async () => {
  let failing = true;
  const puts = stubServer(() => (failing ? new Error("down") : saved("r1")));
  const { wrapper, editor } = await openEditing();
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.insertContent("importante");
  await vi.advanceTimersByTimeAsync(1000);
  expect(wrapper.get("[data-testid=save-banner]").text()).toContain(
    "Tu texto sigue aquí",
  );
  failing = false;
  await wrapper.get("[data-testid=save-retry]").trigger("click");
  await vi.advanceTimersByTimeAsync(0);
  expect(puts).toHaveLength(2);
  expect(status(wrapper).text()).toBe("Guardado");
  expect(wrapper.find("[data-testid=save-banner]").exists()).toBe(false);
});

test("the old-tab banner offers to reload and does not touch the text", async () => {
  stubServer(() => ({ status: 409 }));
  const reload = vi.fn();
  vi.stubGlobal("location", { ...window.location, reload });
  const { wrapper, editor } = await openEditing();
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.insertContent("mi texto");
  await vi.advanceTimersByTimeAsync(1000);
  expect(wrapper.get("[data-testid=save-conflict]").text()).toContain(
    "cambió en otra pestaña",
  );
  expect(wrapper.get("[data-testid=save-conflict]").text()).toContain(
    "si recargas lo perderás",
  );
  expect(editor.getMarkdown()).toContain("mi texto");
  expect(reload).not.toHaveBeenCalled();
  await wrapper.get("[data-testid=save-reload]").trigger("click");
  expect(reload).toHaveBeenCalledOnce();
});

test("the browser warns before closing only while there is unsaved text", async () => {
  stubServer(() => saved("r1"));
  const { editor } = await openEditing();
  const leave = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(leave()).toBe(false);
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.insertContent("a medias");
  await vi.advanceTimersByTimeAsync(0);
  expect(leave()).toBe(true);
  await vi.advanceTimersByTimeAsync(1000);
  expect(leave()).toBe(false);
});

test("text typed in editing mode is saved even if reading mode is chosen before the wait ends", async () => {
  const puts = stubServer(() => saved("r1"));
  const { wrapper, editor } = await openEditing();
  editor.commands.focus("end", { scrollIntoView: false });
  editor.commands.insertContent("pendiente");
  await wrapper.get("[data-testid=mode]").trigger("click");
  await vi.advanceTimersByTimeAsync(1000);
  expect(puts).toHaveLength(1);
  expect(puts[0].markdown).toContain("pendiente");
  expect(status(wrapper).text()).toBe("Guardado");
  expect(wrapper.get("[data-testid=mode]").text()).toBe("Editar");
});
