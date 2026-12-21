import { onBeforeUnmount, ref, type Ref } from "vue";

import type { Script } from "../api/script";

import {
  canReadAloud,
  createReader,
  localSpanishVoice,
  type SpeechItem,
} from "./readAloud";

export function useReadAloud(options: {
  script: Ref<Script | null>;
  activeId: Ref<string | null>;
  speechItems: (fromPieceId: string | null) => SpeechItem[];
}) {
  const supported = canReadAloud();
  const reading = ref(false);
  const hasVoice = ref(supported && localSpanishVoice() !== null);
  if (supported) {
    window.speechSynthesis.onvoiceschanged = () => {
      hasVoice.value = localSpanishVoice() !== null;
    };
  }
  const reader = supported ? createReader(() => (reading.value = false)) : null;

  function stopReading() {
    reader?.stop();
    reading.value = false;
  }

  function toggleReading() {
    if (reading.value) {
      stopReading();
      return;
    }
    const first = options.script.value?.pieces[0]?.id;
    const open = options.activeId.value;
    const toRead = options.speechItems(open === first ? null : open);
    if (reader && toRead.length > 0) {
      reading.value = true;
      reader.start(toRead);
    }
  }

  onBeforeUnmount(() => reader?.stop());

  return { supported, reading, hasVoice, toggleReading, stopReading };
}
