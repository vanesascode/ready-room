import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";

import { recordEvent } from "../events/events";
import {
  fetchInterviews,
  lastInterview,
  rememberInterview,
  requestedInterview,
} from "../interviews/interviews";
import { useLeaveWarning } from "../shared/useLeaveWarning";
import { fetchHealth } from "./health";
import { createSaver, type Saver, type SaveState } from "./save";
import { fetchScript, saveScript, ScriptNotFound, type Script } from "./script";

export type ScriptState =
  "loading" | "empty" | "ready" | "not-found" | "no-interviews" | "error";

export function useScript(getMarkdown: () => string | null) {
  const interviewId = ref(requestedInterview() ?? lastInterview() ?? "");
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

  async function fetchFirstScript(): Promise<Script | null> {
    const [first] = await fetchInterviews();
    interviewId.value = first ?? "";
    return first ? fetchScript(first) : null;
  }

  async function fetchChosenScript(): Promise<Script | null> {
    if (!interviewId.value) {
      return fetchFirstScript();
    }
    try {
      return await fetchScript(interviewId.value);
    } catch (error) {
      if (error instanceof ScriptNotFound && !requestedInterview()) {
        return fetchFirstScript();
      }
      throw error;
    }
  }

  async function loadScript() {
    try {
      script.value = await fetchChosenScript();
      if (!script.value) {
        scriptState.value = "no-interviews";
        return;
      }
      const id = interviewId.value;
      rememberInterview(id);
      scriptState.value =
        script.value.markdown.trim() === "" ? "empty" : "ready";
      saver.value = createSaver({
        send: (markdown, revision, backup) =>
          saveScript(id, markdown, revision, backup),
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
        onFailed: (reason) =>
          void recordEvent({
            event: "save_failed",
            interview: id,
            text: "guion",
            reason,
          }),
      });
    } catch (error) {
      scriptState.value =
        error instanceof ScriptNotFound ? "not-found" : "error";
    }
  }

  useLeaveWarning(() => saver.value?.hasUnsaved() ?? false);

  function reload() {
    window.location.reload();
  }

  onMounted(() => {
    void loadHealth();
    void loadScript();
  });

  onBeforeUnmount(() => saver.value?.dispose());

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
