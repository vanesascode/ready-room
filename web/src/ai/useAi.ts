import { onMounted, ref, type Ref } from "vue";

import {
  fetchAiStatus,
  problemMessage,
  saveAiEnabled,
  type AiStatus,
} from "./ai";

const OFF_IN_CONFIG =
  "La IA está apagada en config.json. Para usarla, pon ai_enabled en true en ese fichero y recarga la página.";

export function useAi(notice: Ref<string | null>) {
  const aiStatus = ref<AiStatus | null>(null);
  const aiProblem = ref("");
  const changingAi = ref(false);
  let shownNotice: string | null = null;

  function showNotice(message: string) {
    shownNotice = message;
    notice.value = message;
  }

  function clearNotice() {
    if (notice.value === shownNotice) {
      notice.value = null;
    }
    shownNotice = null;
  }

  async function refreshAi() {
    try {
      aiStatus.value = await fetchAiStatus();
      aiProblem.value = "";
    } catch (error) {
      aiStatus.value = null;
      aiProblem.value = problemMessage(error);
    }
  }

  async function retryAi() {
    await refreshAi();
    if (aiProblem.value) {
      showNotice(aiProblem.value);
    } else {
      clearNotice();
    }
  }

  async function toggleAi() {
    if (!aiStatus.value || changingAi.value) {
      return;
    }
    if (!aiStatus.value.allowed_by_config) {
      showNotice(OFF_IN_CONFIG);
      return;
    }
    const enabled = !aiStatus.value.enabled;
    changingAi.value = true;
    try {
      aiStatus.value = await saveAiEnabled(enabled);
      clearNotice();
    } catch {
      await refreshAi();
      showNotice(failureMessage(enabled));
    } finally {
      changingAi.value = false;
    }
  }

  function failureMessage(enabled: boolean): string {
    if (enabled && aiStatus.value?.allowed_by_config === false) {
      return OFF_IN_CONFIG;
    }
    if (enabled) {
      return (
        aiProblem.value || "No se ha podido encender la IA. Inténtalo otra vez."
      );
    }
    return aiStatus.value?.enabled === false
      ? "La IA está apagada, pero no se ha podido guardar: si reinicias la app, puede volver a encenderse."
      : "No se ha podido confirmar que la IA esté apagada. Inténtalo otra vez o cierra la app.";
  }

  onMounted(refreshAi);

  return { aiStatus, aiProblem, retryAi, toggleAi };
}
