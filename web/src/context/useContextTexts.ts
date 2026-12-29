import { computed, onBeforeUnmount, reactive, ref, type Ref } from "vue";

import { createSaver, type Saver, type SaveState } from "../api/save";
import { recordEvent } from "../events/events";
import { useLeaveWarning } from "../shared/useLeaveWarning";
import {
  CONTEXT_NAMES,
  fetchContext,
  saveContext,
  type ContextName,
} from "./contextTexts";

export type ContextText = {
  loadState: "loading" | "ready" | "error";
  text: string;
  saveState: SaveState;
};

export type ContextTexts = Record<ContextName, ContextText>;

const notLoaded = (): ContextText => ({
  loadState: "loading",
  text: "",
  saveState: "idle",
});

export function useContextTexts(interviewId: Ref<string>) {
  const contextOpen = ref(false);
  const activeContext = ref<ContextName>("contexto");
  const contextTexts = reactive<ContextTexts>({
    contexto: notLoaded(),
    cv: notLoaded(),
    oferta: notLoaded(),
  });
  const savers = new Map<ContextName, Saver>();
  const loading = new Set<ContextName>();

  const unsavedContexts = computed(() =>
    CONTEXT_NAMES.filter((name) =>
      ["error", "conflict"].includes(contextTexts[name].saveState),
    ),
  );

  async function loadContext(name: ContextName) {
    if (loading.has(name) || savers.has(name)) {
      return;
    }
    loading.add(name);
    const entry = contextTexts[name];
    const id = interviewId.value;
    entry.loadState = "loading";
    try {
      const { text, revision } = await fetchContext(id, name);
      entry.text = text;
      savers.set(
        name,
        createSaver({
          send: (current, base) => saveContext(id, name, current, base),
          getMarkdown: () => entry.text,
          revision,
          onState: (state) => (entry.saveState = state),
          onSaved: () => undefined,
          onFailed: (reason) =>
            void recordEvent({
              event: "save_failed",
              interview: id,
              text: name,
              reason,
            }),
        }),
      );
      entry.loadState = "ready";
    } catch {
      entry.loadState = "error";
    } finally {
      loading.delete(name);
    }
  }

  function openContext() {
    contextOpen.value = true;
    CONTEXT_NAMES.forEach((name) => void loadContext(name));
  }

  function closeContext() {
    contextOpen.value = false;
  }

  function editContext(name: ContextName, text: string) {
    contextTexts[name].text = text;
    savers.get(name)?.edited();
  }

  function retryContext(name: ContextName) {
    savers.get(name)?.retryNow();
  }

  const contextSavers = () => [...savers.values()];

  useLeaveWarning(() => contextSavers().some((saver) => saver.hasUnsaved()));

  onBeforeUnmount(() => contextSavers().forEach((saver) => saver.dispose()));

  return {
    contextOpen,
    activeContext,
    contextTexts,
    unsavedContexts,
    contextSavers,
    openContext,
    closeContext,
    loadContext,
    editContext,
    retryContext,
  };
}
