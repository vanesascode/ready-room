<script setup lang="ts">
defineProps<{ landing: boolean }>();
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <g :transform="landing ? 'translate(0 -3)' : undefined">
      <path d="M12 2c3 2.5 4.5 6 4.5 10v3h-9v-3C7.5 8 9 4.5 12 2z" />
      <circle cx="12" cy="8.5" r="1.6" />
      <path d="M7.5 12 5 15v2h2.5M16.5 12l2.5 3v2h-2.5" />
    </g>
    <path v-if="landing" d="M10 14v2M14 14v2M3 21h18" />
    <path v-else d="M10 18v3M12 18v4M14 18v3" />
  </svg>
</template>
