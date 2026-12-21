import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";

import { fetchHealth } from "./health";
import { createSaver, type Saver, type SaveState } from "./save";
import { fetchScript, saveScript, ScriptNotFound, type Script } from "./script";

const DEFAULT_INTERVIEW = "demo";

export type ScriptState = "loading" | "empty" | "ready" | "not-found" | "error";

export function useScript(getMarkdown: () => string | null) {
  const interviewId =
    new URLSearchParams(window.location.search).get("entrevista") ??
    DEFAULT_INTERVIEW;
  const serverStatus = ref<"checking" | "ok" | "down">("checking");
  const scriptState = ref<ScriptState>("loading");
  const script = ref<Script | null>(null);
  const saveState = ref<SaveState>("idle");
  const saver = shallowRef<Saver | null>(null);

  async function loadHealth() {
    try {
      const health = await fetchHealth();
      serverStatus.value = health.status === "ok" ? "ok" : "down";
    } catch {
      serverStatus.value = "down";
    }
  }

  async function loadScript() {
    try {
      script.value = await fetchScript(interviewId);
      scriptState.value =
        script.value.markdown.trim() === "" ? "empty" : "ready";
      saver.value = createSaver({
        send: (markdown, revision, backup) =>
          saveScript(interviewId, markdown, revision, backup),
        getMarkdown,
        revision: script.value.revision,
        onState: (state) => (saveState.value = state),
        onSaved: (markdown, reply) => {
          script.value = {
            markdown,
            pieces: reply.pieces,
            revision: reply.revision,
          };
        },
      });
    } catch (error) {
      scriptState.value =
        error instanceof ScriptNotFound ? "not-found" : "error";
    }
  }

  function warnBeforeLeaving(event: BeforeUnloadEvent) {
    if (saver.value?.hasUnsaved()) {
      event.preventDefault();
    }
  }

  function reload() {
    window.location.reload();
  }

  onMounted(() => {
    window.addEventListener("beforeunload", warnBeforeLeaving);
    void loadHealth();
    void loadScript();
  });

  onBeforeUnmount(() => {
    saver.value?.dispose();
    window.removeEventListener("beforeunload", warnBeforeLeaving);
  });

  return {
    interviewId,
    serverStatus,
    scriptState,
    script,
    saveState,
    saver,
    reload,
  };
}
