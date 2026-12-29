import { ref, watch, type Ref } from "vue";

import type { Script } from "../api/script";
import { recordEvent } from "../events/events";
import { pieceDomId, PREAMBLE_ID } from "../pieces/pieces";
import { hasPreamble } from "../search/search";

export function useOutlineNavigation(
  interviewId: Ref<string>,
  script: Ref<Script | null>,
  forgetCursor: () => void,
  pieceExists: (id: string) => boolean,
) {
  const activeId = ref<string | null>(null);
  const openMs = ref<number | null>(null);
  const pieceNotFound = ref(false);

  watch(
    script,
    (loaded, before) => {
      if (loaded && !before) {
        activeId.value = loaded.pieces[0]?.id ?? null;
      }
    },
    { flush: "sync" },
  );

  function goToPiece(id: string) {
    const started = performance.now();
    forgetCursor();
    pieceNotFound.value = false;
    activeId.value = id;
    if (id === PREAMBLE_ID) {
      const container = document.querySelector<HTMLElement>(
        "[data-testid=script-scroll]",
      );
      if (container) {
        container.scrollTop = 0;
      }
    } else {
      document
        .getElementById(pieceDomId(id))
        ?.scrollIntoView({ block: "start" });
    }
    requestAnimationFrame(() =>
      setTimeout(() => {
        openMs.value = Math.round(performance.now() - started);
      }, 0),
    );
  }

  function openPiece(id: string) {
    goToPiece(id);
    if (id !== PREAMBLE_ID) {
      void recordEvent({
        event: "section_opened",
        interview: interviewId.value,
        piece: id,
      });
    }
  }

  function followLink(id: string) {
    if (pieceExists(id)) {
      openPiece(id);
    } else {
      pieceNotFound.value = true;
    }
  }

  function updateActivePiece(event: Event) {
    const container = event.currentTarget as HTMLElement;
    const top = container.getBoundingClientRect().top + 8;
    let current: string | null = null;
    for (const heading of container.querySelectorAll<HTMLElement>(
      "[data-piece][id]",
    )) {
      if (heading.getBoundingClientRect().top > top) {
        break;
      }
      current = heading.dataset.piece ?? null;
    }
    activeId.value =
      current ??
      (script.value && hasPreamble(script.value.markdown)
        ? PREAMBLE_ID
        : (script.value?.pieces[0]?.id ?? null));
  }

  return {
    activeId,
    openMs,
    pieceNotFound,
    goToPiece,
    openPiece,
    followLink,
    updateActivePiece,
  };
}
