import { ref, type Ref } from "vue";

import type { Saver } from "../api/save";
import { fetchInterviews } from "./interviews";
import { openInterview } from "./openInterview";

export function useInterviewSwitch(options: {
  interviewId: Ref<string>;
  saver: Ref<Saver | null>;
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
    const saver = options.saver.value;
    if (saver?.hasUnsaved()) {
      await saver.saveNow();
      if (saver.hasUnsaved()) {
        options.notice.value = `Hay cambios sin guardar, así que sigues en «${options.interviewId.value}». Cuando ponga «Guardado», vuelve a elegir «${id}».`;
        return;
      }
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
