<script setup lang="ts">
import { computed } from "vue";

import { euros, spendNote, type AiStatus } from "./ai";

const props = defineProps<{ status: AiStatus | null; problem: string }>();

const emit = defineEmits<{ toggle: []; retry: [] }>();

const note = computed(() => (props.status ? spendNote(props.status) : ""));
</script>

<template>
  <div class="ai" data-testid="ai-strip">
    <template v-if="status">
      <button
        type="button"
        role="switch"
        class="ai-switch"
        data-testid="ai-switch"
        aria-label="IA"
        :aria-checked="status.enabled"
        :title="status.enabled ? 'Apagar IA' : 'Encender IA'"
        @click="emit('toggle')"
      >
        {{ status.enabled ? "IA ON" : "IA OFF" }}
      </button>
      <span
        class="ai-spend"
        data-testid="ai-spend"
        role="status"
        :data-state="status.state"
        :title="`Gasto de IA este mes: ${euros(status.spent_eur)} de ${euros(status.limit_eur)}`"
        >{{ euros(status.spent_eur) }}{{ note && ` · ${note}` }}</span
      >
    </template>
    <button
      v-else
      type="button"
      class="ai-switch"
      data-testid="ai-retry"
      :title="problem"
      @click="emit('retry')"
    >
      IA sin datos
    </button>
  </div>
</template>
