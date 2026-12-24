import { ref, type Ref } from "vue";

import type { Saver } from "../api/save";
import { fetchInterviews } from "./interviews";
import { openInterview } from "./openInterview";

export function useInterviewSwitch(options: {
  interviewId: Ref<string>;
  savers: () => Saver[];
  notice: Ref<string | null>;
}) {
  const interviews = ref<string[]>([]);
  const interviewsOpen = ref(false);

  async function openInterviews() {
    try {
      interviews.value = await fetchInterviews();
      interviewsOpen.value = true;
    } catch {
      options.notice.value = "No se puede cargar la lista de guiones.";
    }
  }

  function closeInterviews() {
    interviewsOpen.value = false;
  }

  async function chooseInterview(id: string) {
    closeInterviews();
    if (id === options.interviewId.value) {
      return;
    }
    const unsaved = () =>
      options.savers().filter((saver) => saver.hasUnsaved());
    await Promise.all(unsaved().map((saver) => saver.saveNow()));
    if (unsaved().length > 0) {
      if (unsaved().some((saver) => saver.hasConflict())) {
        options.notice.value = `Sigues en «${options.interviewId.value}» porque aquí hay un texto que cambió en otra pestaña y ya no se guarda. Copia lo que quieras conservar y recarga la página antes de elegir «${id}».`;
        return;
      }
      options.notice.value = `Hay cambios sin guardar, así que sigues en «${options.interviewId.value}». Cuando ponga «Guardado», vuelve a elegir «${id}».`;
      return;
    }
    openInterview(id);
  }

  return {
    interviews,
    interviewsOpen,
    openInterviews,
    closeInterviews,
    chooseInterview,
  };
}
