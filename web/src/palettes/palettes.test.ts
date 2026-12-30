import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import { menuPlace } from "./menuPlace";
import { playPaletteSound } from "./paletteSound";

vi.mock("./paletteSound", () => ({ playPaletteSound: vi.fn() }));

let wrapper: ReturnType<typeof mount>;

async function open() {
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
}

const trigger = () => wrapper.get("[data-testid=palette]");
const shown = () => trigger().attributes("aria-label")?.replace("Paleta: ", "");
const option = (id: string) => wrapper.find(`[data-testid=palette-${id}]`);

async function choose(id: string) {
  await trigger().trigger("click");
  await option(id).trigger("click");
}

const applied = () => document.documentElement.dataset.palette;

beforeEach(() => {
  localStorage.removeItem("palette");
  vi.mocked(playPaletteSound).mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        markdown: "## 1 Uno\n",
        pieces: [{ id: "1", title: "Uno" }],
        revision: "r0",
      }),
    })),
  );
});

afterEach(() => {
  wrapper.unmount();
  vi.unstubAllGlobals();
});

test("the first time it opens with Holodeck", async () => {
  await open();
  expect(shown()).toBe("Holodeck");
  expect(applied()).toBe("holodeck");
});

test("the chosen palette is applied at once and survives a reload", async () => {
  await open();
  await choose("voyager");
  expect(applied()).toBe("voyager");
  wrapper.unmount();
  delete document.documentElement.dataset.palette;
  await open();
  expect(shown()).toBe("Voyager");
  expect(applied()).toBe("voyager");
});

test("the palette stays in interview mode", async () => {
  await open();
  await choose("picard");
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(applied()).toBe("picard");
});

test("a saved palette that no longer exists falls back to Holodeck", async () => {
  localStorage.setItem("palette", "enterprise-j");
  await open();
  expect(shown()).toBe("Holodeck");
  expect(applied()).toBe("holodeck");
});

test("the list marks the current palette and Escape closes it", async () => {
  await open();
  await choose("classic");
  (trigger().element as HTMLElement).focus();
  await trigger().trigger("click");
  expect(option("classic").attributes("aria-pressed")).toBe("true");
  expect(option("holodeck").attributes("aria-pressed")).toBe("false");
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await flushPromises();
  expect(option("classic").exists()).toBe(false);
  expect(document.activeElement).toBe(trigger().element);
});

test("every colour bar opens the list, and a click outside closes it", async () => {
  await open();
  const bars = wrapper.findAll("[data-opens-palette]");
  expect(bars).toHaveLength(11);
  for (const bar of bars) {
    await bar.trigger("click");
    expect(option("classic").exists()).toBe(true);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(option("classic").exists()).toBe(false);
  }
});

test("in interview mode the bars do nothing", async () => {
  await open();
  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(wrapper.findAll("[data-opens-palette]")).toHaveLength(0);
});

test("the list opens towards the side with more room", () => {
  expect(menuPlace(50, 40, 700)).toEqual({
    "--menu-x": "50px",
    maxHeight: "638px",
    top: "50px",
  });
  expect(menuPlace(50, 680, 700)).toEqual({
    "--menu-x": "50px",
    maxHeight: "658px",
    bottom: "30px",
  });
});

test("opening the list and changing the palette sound, repeating it does not", async () => {
  await open();
  await wrapper.get("[data-opens-palette]").trigger("click");
  expect(playPaletteSound).toHaveBeenCalledTimes(1);
  await option("classic").trigger("click");
  expect(option("classic").exists()).toBe(false);
  expect(playPaletteSound).toHaveBeenCalledTimes(2);
  await trigger().trigger("click");
  expect(playPaletteSound).toHaveBeenCalledTimes(3);
  await option("classic").trigger("click");
  expect(option("classic").exists()).toBe(false);
  expect(playPaletteSound).toHaveBeenCalledTimes(3);
});

test("with the keyboard the trigger also closes the list, without sound", async () => {
  await open();
  await trigger().trigger("click");
  await trigger().trigger("click");
  expect(option("classic").exists()).toBe(false);
  expect(playPaletteSound).toHaveBeenCalledTimes(1);
});

test("the list closes when the focus leaves it or the window is resized", async () => {
  await open();
  await trigger().trigger("click");
  (option("voyager").element as HTMLElement).focus();
  (wrapper.get("[data-testid=search]").element as HTMLElement).focus();
  await flushPromises();
  expect(option("classic").exists()).toBe(false);
  await trigger().trigger("click");
  window.dispatchEvent(new Event("resize"));
  await flushPromises();
  expect(option("classic").exists()).toBe(false);
});

test("choosing with the mouse leaves the focus where it was", async () => {
  await open();
  const search = wrapper.get("[data-testid=search]").element as HTMLElement;
  const press = (element: Element) =>
    element.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
    );
  search.focus();
  const bar = wrapper.get("[data-opens-palette]");
  expect(press(bar.element)).toBe(false);
  await bar.trigger("click");
  expect(press(option("voyager").element)).toBe(false);
  await option("voyager").trigger("click");
  expect(applied()).toBe("voyager");
  expect(document.activeElement).toBe(search);
});
