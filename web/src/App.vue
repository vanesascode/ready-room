<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { fetchHealth } from "./health";

const serverStatus = ref<"checking" | "ok" | "down">("checking");

const messages = {
  checking: "Comprobando el servidor…",
  ok: "Servidor conectado",
  down: "No se puede conectar con el servidor",
};
const message = computed(() => messages[serverStatus.value]);

onMounted(async () => {
  try {
    const health = await fetchHealth();
    serverStatus.value = health.status === "ok" ? "ok" : "down";
  } catch {
    serverStatus.value = "down";
  }
});
</script>

<template>
  <main>
    <h1>Asistente de entrevistas</h1>
    <p data-testid="server-status">{{ message }}</p>
  </main>
</template>
