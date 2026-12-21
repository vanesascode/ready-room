import type { Node } from "@tiptap/pm/model";

export type SpeechItem = { text: string; title: boolean };

export const TITLE_PAUSE_MS = 800;

export function speechItems(
  doc: Node,
  fromPieceId: string | null,
): SpeechItem[] {
  const items: SpeechItem[] = [];
  doc.descendants((node) => {
    if (fromPieceId !== null && node.attrs.pieceId === fromPieceId) {
      items.length = 0;
    }
    if (!node.isTextblock) {
      return true;
    }
    const text = node
      .textBetween(0, node.content.size, " ", " ")
      .replace(/\s+/g, " ")
      .trim();
    if (text !== "") {
      items.push({ text, title: node.type.name === "heading" });
    }
    return false;
  });
  return items;
}

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?…:;])\s+/).filter((part) => part !== "");
}

export function localSpanishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.localService);
  return (
    voices.find((voice) => voice.lang.replace("_", "-") === "es-ES") ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith("es")) ??
    null
  );
}

export function canReadAloud(): boolean {
  return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export type Reader = { start: (items: SpeechItem[]) => void; stop: () => void };

export function createReader(onEnd: () => void): Reader {
  const synth = window.speechSynthesis;
  let queue: { text: string; pauseBefore: number; pauseAfter: number }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let session = 0;

  function finish() {
    running = false;
    onEnd();
  }

  function next(delay: number) {
    timer = setTimeout(() => {
      if (!running) {
        return;
      }
      const item = queue.shift();
      if (!item) {
        finish();
        return;
      }
      speak(item, session);
    }, delay);
  }

  function speak(item: (typeof queue)[number], reading: number) {
    const utterance = new SpeechSynthesisUtterance(item.text);
    utterance.lang = "es-ES";
    const voice = localSpanishVoice();
    if (!voice) {
      finish();
      return;
    }
    utterance.voice = voice;
    utterance.onend = () => {
      if (running && reading === session) {
        next(item.pauseAfter + (queue[0]?.pauseBefore ?? 0));
      }
    };
    utterance.onerror = () => {
      if (running && reading === session) {
        finish();
      }
    };
    synth.speak(utterance);
  }

  return {
    start(items) {
      synth.cancel();
      clearTimeout(timer);
      queue = items.flatMap((item) => {
        const parts = item.title ? [item.text] : sentences(item.text);
        return parts.map((text) => ({
          text,
          pauseBefore: item.title ? TITLE_PAUSE_MS : 0,
          pauseAfter: item.title ? TITLE_PAUSE_MS : 0,
        }));
      });
      running = true;
      session += 1;
      next(0);
    },
    stop() {
      if (!running) {
        return;
      }
      running = false;
      clearTimeout(timer);
      queue = [];
      synth.cancel();
    },
  };
}
