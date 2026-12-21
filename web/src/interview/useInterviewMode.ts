import { computed, nextTick, ref } from "vue";

export function useInterviewMode(options: {
  onTakeoff: () => void;
  focusUndoButton: (interviewing: boolean) => void;
}) {
  const interviewing = ref(false);
  const editing = computed(() => !interviewing.value);

  async function setInterviewing(on: boolean) {
    if (on) {
      options.onTakeoff();
    }
    interviewing.value = on;
    await nextTick();
    options.focusUndoButton(on);
  }

  return { interviewing, editing, setInterviewing };
}
