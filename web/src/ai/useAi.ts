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
    notice.value = aiProblem.value || null;
  }

  async function toggleAi() {
    if (!aiStatus.value || changingAi.value) {
      return;
    }
    if (!aiStatus.value.allowed_by_config) {
      notice.value = OFF_IN_CONFIG;
      return;
    }
    const enabled = !aiStatus.value.enabled;
    changingAi.value = true;
    try {
      aiStatus.value = await saveAiEnabled(enabled);
    } catch {
      await refreshAi();
      notice.value = failureMessage(enabled);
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
