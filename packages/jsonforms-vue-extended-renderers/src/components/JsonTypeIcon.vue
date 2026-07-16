<template>
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    :aria-label="`${type} type`"
  >
    <title>{{ type }}</title>
    <path
      v-if="type === 'object'"
      d="M8 3c-1.5 0-3 1-3 3v3c0 1.5-1 2-2 2 1 0 2 .5 2 2v3c0 2 1.5 3 3 3M16 3c1.5 0 3 1 3 3v3c0 1.5 1 2 2 2-1 0-2 .5-2 2v3c0 2-1.5 3-3 3"
    />
    <path v-else-if="type === 'array'" d="M8 4H5v16h3M16 4h3v16h-3" />
    <path v-else-if="type === 'string'" d="M7 8h10M7 12h10M7 16h6" />
    <template v-else-if="type === 'number' || type === 'integer'">
      <path d="M9 4v16M15 4v16" />
      <path d="M4 9h16M4 15h16" />
    </template>
    <path v-else-if="type === 'boolean'" d="m4 12 5 5L20 7" class="boolean-icon" />
    <template v-else>
      <circle cx="12" cy="12" r="9" />
      <path d="m18.5 5.5-13 13" />
    </template>
  </svg>
</template>

<script setup lang="ts">
defineProps<{
  type: 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean' | 'null';
}>();
</script>

<style scoped>
svg {
  display: block;
  flex: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2.5;
}

.boolean-icon {
  stroke-width: 3;
}
</style>
