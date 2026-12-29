import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import { RETRY_DELAYS_MS, SAVE_DELAY_MS } from "../api/save";
import ContextView from "../context/ContextView.vue";
import ScriptDocument from "../editor/ScriptDocument.vue";
import ScriptOutline from "../outline/ScriptOutline.vue";
import { RESEND_DELAY_MS } from "./events";

const PIECES = [
  { id: "1", title: "Uno" },
  { id: "2", title: "Dos" },
  { id: "3", title: "Tres" },
];
const SCRIPT =
  "Antes de todo.\n\n## 1 Uno\n\n## 2 Dos\n\n## 3 Tres\n\nzanahoria\n";

let events: Record<string, unknown>[];
let putStatus: number;
let eventsFail: boolean;
let wrapper: ReturnType<typeof mount>;

function reply(status: number, body: unknown) {
  return { ok: status < 300, status, json: async () => body };
}

beforeEach(async () => {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  events = [];
  putStatus = 200;
  eventsFail = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/eventos") {
        if (eventsFail) {
          throw new Error("network");
        }
        events.push(JSON.parse(init?.body as string));
        return reply(204, undefined);
      }
      if (init?.method === "PUT") {
        return reply(putStatus, { revision: "r1", pieces: PIECES });
      }
      if (url.endsWith("/cv")) {
        return reply(200, { text: "", revision: "c0" });
      }
      return reply(200, { markdown: SCRIPT, pieces: PIECES, revision: "r0" });
    }),
  );
  window.history.replaceState({}, "", "/");
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
});

afterEach(() => {
  wrapper.unmount();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const opened = (piece: string) => ({
  event: "section_opened",
  interview: "demo",
  piece,
});

const failed = (text: string, reason: string) => ({
  event: "save_failed",
  interview: "demo",
  text,
  reason,
});

async function edit() {
  wrapper.getComponent(ScriptDocument).vm.$emit("edited");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
}

test("opening the page records nothing", () => {
  expect(events).toEqual([]);
});

test("a piece opened from the outline, the search or a link is recorded", async () => {
  const outline = wrapper.getComponent(ScriptOutline);
  outline.vm.$emit("select", "2");
  await wrapper.get("[data-testid=search]").setValue("zanahoria");
  await vi.advanceTimersByTimeAsync(200);
  wrapper.getComponent(ScriptDocument).vm.$emit("follow-link", "1");
  await flushPromises();
  expect(events).toEqual([opened("2"), opened("3"), opened("1")]);
});

test("scrolling, moving a piece, a broken link and the text before the first piece are not recorded", async () => {
  await wrapper.get("[data-testid=script-scroll]").trigger("scroll");
  const outline = wrapper.getComponent(ScriptOutline);
  outline.vm.$emit("move-by", "1", 1);
  await flushPromises();
  expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  wrapper.getComponent(ScriptDocument).vm.$emit("follow-link", "99");
  outline.vm.$emit("select", "inicio");
  await flushPromises();
  expect(events).toEqual([]);
});

test("a piece still opens when the event cannot be recorded", async () => {
  eventsFail = true;
  wrapper.getComponent(ScriptOutline).vm.$emit("select", "2");
  await flushPromises();
  expect(wrapper.getComponent(ScriptOutline).props("activeId")).toBe("2");
});

test("a failed save is recorded once, not again on each retry", async () => {
  putStatus = 500;
  await edit();
  await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1]);
  expect(events).toEqual([failed("guion", "error")]);
  putStatus = 200;
  await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[2]);
  putStatus = 500;
  await edit();
  expect(events).toHaveLength(2);
});

test("a failed save is recorded when the server comes back", async () => {
  putStatus = 500;
  eventsFail = true;
  await edit();
  await vi.advanceTimersByTimeAsync(RESEND_DELAY_MS);
  expect(events).toEqual([]);
  putStatus = 200;
  eventsFail = false;
  await vi.advanceTimersByTimeAsync(RESEND_DELAY_MS * 2);
  expect(events).toEqual([failed("guion", "error")]);
});

test("an opened piece that could not be recorded is not sent later", async () => {
  eventsFail = true;
  wrapper.getComponent(ScriptOutline).vm.$emit("select", "2");
  await flushPromises();
  eventsFail = false;
  await vi.advanceTimersByTimeAsync(RESEND_DELAY_MS * 2);
  expect(events).toEqual([]);
});

test("a save rejected because the text changed elsewhere is recorded", async () => {
  putStatus = 409;
  await edit();
  expect(events).toEqual([failed("guion", "conflict")]);
});

test("a failed save of the CV says which text it was", async () => {
  await wrapper.get("[data-testid=open-context]").trigger("click");
  await flushPromises();
  putStatus = 500;
  wrapper.getComponent(ContextView).vm.$emit("edit", "cv", "Texto privado");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(events).toEqual([failed("cv", "error")]);
});
