import { Editor } from "@tiptap/core";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import App from "../App.vue";
import { editorExtensions } from "../editor/editorExtensions";
import { createReader, speechItems, TITLE_PAUSE_MS } from "./readAloud";

const editors: Editor[] = [];

function itemsOf(markdown: string, fromPieceId: string | null = null) {
  const editor = new Editor({
    extensions: editorExtensions(),
    content: markdown,
    contentType: "markdown",
  });
  editors.push(editor);
  return speechItems(editor.state.doc, fromPieceId);
}

type Voice = { lang: string; name: string; localService: boolean };

type Spoken = {
  text: string;
  lang: string;
  voice: Voice | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

let spoken: Spoken[];
let synth: {
  speak: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
  getVoices: () => Voice[];
  onvoiceschanged?: (() => void) | null;
};

beforeEach(() => {
  vi.useFakeTimers();
  spoken = [];
  synth = {
    speak: vi.fn((utterance: Spoken) => spoken.push(utterance)),
    cancel: vi.fn(),
    getVoices: () => [
      { lang: "en-US", name: "English", localService: true },
      { lang: "es-MX", name: "México", localService: true },
      { lang: "es-ES", name: "España", localService: true },
    ],
  };
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      text: string;
      lang = "";
      voice: Voice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
});

afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function finishCurrent() {
  spoken[spoken.length - 1].onend?.();
  await vi.advanceTimersByTimeAsync(0);
}

test("the script is read block by block, with titles marked and table cells included", () => {
  expect(
    itemsOf(
      "Antes\n\n## 1 Yo\n\nSoy ==Vanesa==.\n\n- uno\n- dos\n\n| A | B |\n| --- | --- |\n| c | d |\n",
    ),
  ).toEqual([
    { text: "Antes", title: false },
    { text: "Yo", title: true },
    { text: "Soy Vanesa.", title: false },
    { text: "uno", title: false },
    { text: "dos", title: false },
    { text: "A", title: false },
    { text: "B", title: false },
    { text: "c", title: false },
    { text: "d", title: false },
  ]);
});

test("subheadings are titles too and line breaks become spaces", () => {
  expect(itemsOf("## 1 Uno\n\n### Sub\n\nlínea<br>otra\n")).toEqual([
    { text: "Uno", title: true },
    { text: "Sub", title: true },
    { text: "línea otra", title: false },
  ]);
});

test("reading starts at the open piece and goes on to the end", () => {
  const markdown =
    "Antes\n\n## 1 Uno\n\nA.\n\n## 2 Dos\n\nB.\n\n## 3 Tres\n\nC.\n";
  expect(itemsOf(markdown, "2")).toEqual([
    { text: "Dos", title: true },
    { text: "B.", title: false },
    { text: "Tres", title: true },
    { text: "C.", title: false },
  ]);
});

test("with the introduction or no piece open, the whole script is read", () => {
  const markdown = "Antes\n\n## 1 Uno\n\nA.\n";
  const all = [
    { text: "Antes", title: false },
    { text: "Uno", title: true },
    { text: "A.", title: false },
  ];
  expect(itemsOf(markdown, "inicio")).toEqual(all);
  expect(itemsOf(markdown, null)).toEqual(all);
});

test("titles have a pause before and after, and text is read in Spanish", async () => {
  const onEnd = vi.fn();
  const reader = createReader(onEnd);
  reader.start([
    { text: "Intro.", title: false },
    { text: "Yo", title: true },
    { text: "Hola. Qué tal.", title: false },
  ]);
  await vi.advanceTimersByTimeAsync(0);
  expect(spoken.map((item) => item.text)).toEqual(["Intro."]);
  expect(spoken[0].lang).toBe("es-ES");
  expect(spoken[0].voice?.lang).toBe("es-ES");

  await finishCurrent();
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS - 1);
  expect(spoken).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(spoken.map((item) => item.text)).toEqual(["Intro.", "Yo"]);

  await finishCurrent();
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS - 1);
  expect(spoken).toHaveLength(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(spoken.map((item) => item.text)).toEqual(["Intro.", "Yo", "Hola."]);

  await finishCurrent();
  expect(spoken.map((item) => item.text)).toEqual([
    "Intro.",
    "Yo",
    "Hola.",
    "Qué tal.",
  ]);
  expect(onEnd).not.toHaveBeenCalled();
  await finishCurrent();
  expect(onEnd).toHaveBeenCalledOnce();
});

test("stopping cancels the voice and nothing more is read", async () => {
  const onEnd = vi.fn();
  const reader = createReader(onEnd);
  reader.start([
    { text: "Uno.", title: false },
    { text: "Dos.", title: false },
  ]);
  await vi.advanceTimersByTimeAsync(0);
  reader.stop();
  expect(synth.cancel).toHaveBeenCalled();
  await finishCurrent();
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS * 2);
  expect(spoken.map((item) => item.text)).toEqual(["Uno."]);
  expect(onEnd).not.toHaveBeenCalled();
});

const mounted: ReturnType<typeof mount>[] = [];

async function openApp(
  markdown = "## 1 Uno\n\nTexto uno.\n",
  pieces = [{ id: "1", title: "Uno" }],
) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: async () =>
          url.startsWith("/api/health")
            ? { status: "ok" }
            : {
                markdown,
                pieces,
                revision: "r0",
              },
      }),
    ),
  );
  window.history.replaceState({}, "", "/");
  const wrapper = mount(App, { attachTo: document.body });
  mounted.push(wrapper);
  await vi.runAllTimersAsync();
  await flushPromises();
  return wrapper;
}

afterEach(() => mounted.splice(0).forEach((wrapper) => wrapper.unmount()));

test("«Leer» reads the whole script aloud and turns into «Parar» while it reads", async () => {
  const wrapper = await openApp();
  const button = wrapper.get("[data-testid=read-aloud]");
  expect(button.text()).toBe("Leer");

  await button.trigger("click");
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS);
  expect(spoken.map((item) => item.text)).toEqual(["Uno"]);
  expect(button.text()).toBe("Parar");
  expect(button.attributes("aria-pressed")).toBe("true");

  await finishCurrent();
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS);
  expect(spoken.map((item) => item.text)).toEqual(["Uno", "Texto uno."]);
  await finishCurrent();
  expect(button.text()).toBe("Leer");
});

test("«Leer» starts at the piece opened in the outline", async () => {
  const wrapper = await openApp(
    "## 1 Uno\n\nTexto uno.\n\n## 2 Dos\n\nTexto dos.\n",
    [
      { id: "1", title: "Uno" },
      { id: "2", title: "Dos" },
    ],
  );
  Element.prototype.scrollIntoView = vi.fn();
  await wrapper.findAll("[data-testid=outline-item]")[1].trigger("click");
  await wrapper.get("[data-testid=read-aloud]").trigger("click");
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS);
  expect(spoken.map((item) => item.text)).toEqual(["Dos"]);
});

test("with an introduction, «Leer» starts at the introduction when the first piece is open", async () => {
  const wrapper = await openApp("Antes de todo.\n\n## 1 Uno\n\nTexto uno.\n");
  await wrapper.get("[data-testid=read-aloud]").trigger("click");
  await vi.advanceTimersByTimeAsync(0);
  expect(spoken.map((item) => item.text)).toEqual(["Antes de todo."]);
});

test("«Parar» stops the voice", async () => {
  const wrapper = await openApp();
  await wrapper.get("[data-testid=read-aloud]").trigger("click");
  await wrapper.get("[data-testid=read-aloud]").trigger("click");
  expect(synth.cancel).toHaveBeenCalled();
  expect(wrapper.get("[data-testid=read-aloud]").text()).toBe("Leer");
});

test("taking off stops the reading and hides «Leer»; landing brings it back", async () => {
  const wrapper = await openApp();
  await wrapper.get("[data-testid=read-aloud]").trigger("click");
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS);
  synth.cancel.mockClear();

  await wrapper.get("[data-testid=interview-start]").trigger("click");
  expect(synth.cancel).toHaveBeenCalled();
  expect(wrapper.find("[data-testid=read-aloud]").exists()).toBe(false);

  await wrapper.get("[data-testid=interview-end]").trigger("click");
  expect(wrapper.get("[data-testid=read-aloud]").text()).toBe("Leer");
});

test("a late notice from a cancelled voice does not stop the new reading", async () => {
  const onEnd = vi.fn();
  const reader = createReader(onEnd);
  reader.start([{ text: "Uno.", title: false }]);
  await vi.advanceTimersByTimeAsync(0);
  const cancelled = spoken[0];
  reader.stop();
  reader.start([
    { text: "Dos.", title: false },
    { text: "Tres.", title: false },
  ]);
  await vi.advanceTimersByTimeAsync(0);
  cancelled.onerror?.();
  cancelled.onend?.();
  await vi.advanceTimersByTimeAsync(TITLE_PAUSE_MS);
  expect(onEnd).not.toHaveBeenCalled();
  expect(spoken.map((item) => item.text)).toEqual(["Uno.", "Dos."]);
  await finishCurrent();
  expect(spoken.map((item) => item.text)).toEqual(["Uno.", "Dos.", "Tres."]);
});

test("a voice error ends the reading", async () => {
  const onEnd = vi.fn();
  createReader(onEnd).start([
    { text: "Uno.", title: false },
    { text: "Dos.", title: false },
  ]);
  await vi.advanceTimersByTimeAsync(0);
  spoken[0].onerror?.();
  expect(onEnd).toHaveBeenCalledOnce();
});

test("only a voice installed on the computer reads, never a cloud voice", async () => {
  synth.getVoices = () => [
    { lang: "es-ES", name: "Nube", localService: false },
    { lang: "es-ES", name: "Equipo", localService: true },
  ];
  createReader(vi.fn()).start([{ text: "Hola.", title: false }]);
  await vi.advanceTimersByTimeAsync(0);
  expect(spoken[0].voice?.name).toBe("Equipo");
});

test("with only cloud voices in Spanish, nothing is read and the reading ends", async () => {
  synth.getVoices = () => [
    { lang: "es-ES", name: "Nube", localService: false },
    { lang: "en-US", name: "English", localService: true },
  ];
  const onEnd = vi.fn();
  createReader(onEnd).start([{ text: "Hola.", title: false }]);
  await vi.advanceTimersByTimeAsync(0);
  expect(spoken).toEqual([]);
  expect(onEnd).toHaveBeenCalledOnce();
});

test("without a Spanish voice installed, «Leer» is disabled and says why", async () => {
  synth.getVoices = () => [
    { lang: "es-ES", name: "Nube", localService: false },
  ];
  const wrapper = await openApp();
  const button = wrapper.get("[data-testid=read-aloud]");
  expect(button.attributes("disabled")).toBeDefined();
  expect(button.attributes("title")).toBe(
    "No hay voz española instalada en este equipo",
  );
});

test("«Leer» turns on when the browser finishes loading its voices", async () => {
  const voices = synth.getVoices();
  synth.getVoices = () => [];
  const wrapper = await openApp();
  const button = () => wrapper.get("[data-testid=read-aloud]");
  expect(button().attributes("disabled")).toBeDefined();
  synth.getVoices = () => voices;
  synth.onvoiceschanged?.();
  await wrapper.vm.$nextTick();
  expect(button().attributes("disabled")).toBeUndefined();
});
