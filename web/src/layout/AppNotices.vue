<script setup lang="ts">
import type { SaveState } from "../api/save";
import type { Rejection } from "../editor/pieceGuard";

defineProps<{ saveState: SaveState }>();

const emit = defineEmits<{ retry: []; reload: [] }>();

const rejection = defineModel<Rejection | null>("rejection", {
  required: true,
});
const notice = defineModel<string | null>("notice", { required: true });
const pieceNotFound = defineModel<boolean>("pieceNotFound", {
  required: true,
});

const rejectionMessages: Record<Rejection, string> = {
  create: "No puedes empezar una línea así: las piezas se crean con «+ Pieza».",
  change:
    "Ese cambio rompería la pieza y no se ha hecho. Escribe solo el título.",
};
</script>

<template>
  <div
    v-if="saveState === 'error'"
    class="warning save-banner"
    data-testid="save-banner"
    role="alert"
  >
    <span>
      No se puede guardar: el servidor no responde. Lo que escribas ahora no
      queda guardado hasta que vuelva. Tu texto sigue aquí; reintentando.
    </span>
    <button type="button" data-testid="save-retry" @click="emit('retry')">
      Reintentar
    </button>
  </div>
  <div
    v-if="saveState === 'conflict'"
    class="warning save-banner"
    data-testid="save-conflict"
    role="alert"
  >
    <span>
      Este guion cambió en otra pestaña, así que lo que escribes aquí ya no se
      guarda. Tu texto sigue en pantalla, pero si recargas lo perderás.
    </span>
    <button type="button" data-testid="save-reload" @click="emit('reload')">
      Recargar
    </button>
  </div>
  <div
    v-if="rejection"
    data-testid="edit-rejected"
    role="alert"
    class="warning floating"
  >
    <span>{{ rejectionMessages[rejection] }}</span>
    <button
      type="button"
      data-testid="edit-rejected-close"
      @click="rejection = null"
    >
      Cerrar
    </button>
  </div>
  <div v-if="notice" data-testid="notice" role="alert" class="warning floating">
    <span>{{ notice }}</span>
    <button type="button" data-testid="notice-close" @click="notice = null">
      Cerrar
    </button>
  </div>
  <div
    v-if="pieceNotFound"
    data-testid="piece-not-found"
    role="alert"
    class="warning floating"
  >
    <span>No encuentro esa pieza.</span>
    <button
      type="button"
      data-testid="piece-not-found-close"
      @click="pieceNotFound = false"
    >
      Cerrar
    </button>
  </div>
</template>
