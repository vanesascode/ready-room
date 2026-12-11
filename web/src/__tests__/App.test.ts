import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vitest";

import App from "../App.vue";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("shows connected when the server health is ok", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ status: "ok" }) }),
  );
  const wrapper = mount(App);
  await flushPromises();
  expect(wrapper.get("[data-testid=server-status]").text()).toBe(
    "Servidor conectado",
  );
});

test("shows an error when the server is unreachable", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
  const wrapper = mount(App);
  await flushPromises();
  expect(wrapper.get("[data-testid=server-status]").text()).toBe(
    "No se puede conectar con el servidor",
  );
});
