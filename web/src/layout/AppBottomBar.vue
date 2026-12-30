<script setup lang="ts">
import { ref } from "vue";

import ShipIcon from "../shared/ShipIcon.vue";

defineProps<{ canTakeOff: boolean }>();

const emit = defineEmits<{ takeoff: [] }>();

const takeoffButton = ref<HTMLButtonElement | null>(null);

defineExpose({ focusShip: () => takeoffButton.value?.focus() });
</script>

<template>
  <div class="bottom" data-testid="bottom-bar">
    <div class="elbow-b" data-opens-palette />
    <div class="row">
      <div class="b1" aria-hidden="true" data-opens-palette />
      <div class="b2" aria-hidden="true" data-opens-palette />
      <span class="txt" aria-hidden="true">FLOTA ESTELAR / LCARS</span>
      <slot />
      <button
        v-if="canTakeOff"
        ref="takeoffButton"
        type="button"
        class="ship"
        data-testid="interview-start"
        aria-label="Modo entrevista"
        title="Modo entrevista: deja solo lo imprescindible"
        @click="emit('takeoff')"
      >
        <ShipIcon :landing="false" />
      </button>
      <div class="end" aria-hidden="true" data-opens-palette />
    </div>
  </div>
</template>
