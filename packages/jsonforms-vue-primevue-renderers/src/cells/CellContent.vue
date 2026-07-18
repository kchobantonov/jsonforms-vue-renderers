<template>
  <div
    class="jsonforms-primevue-cell"
    :class="{ 'jsonforms-primevue-cell-invalid': hasErrors }"
  >
    <div class="jsonforms-primevue-cell-control"><slot /></div>
    <span v-if="hasErrors" class="jsonforms-primevue-cell-error">
      <button
        type="button"
        :aria-label="`Validation error: ${errors}`"
        :title="errors"
      >
        <i class="pi pi-exclamation-circle" />
      </button>
      <span role="tooltip">{{ errors }}</span>
    </span>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ errors?: string }>();
const hasErrors = computed(() => !!props.errors?.trim());
</script>
<style scoped>
.jsonforms-primevue-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.375rem;
}
.jsonforms-primevue-cell-control {
  min-width: 0;
  flex: 1;
}
.jsonforms-primevue-cell-invalid :deep(input),
.jsonforms-primevue-cell-invalid :deep(.p-select),
.jsonforms-primevue-cell-invalid :deep(.p-datepicker) {
  border-color: var(--p-red-500, #ef4444) !important;
}
.jsonforms-primevue-cell-error {
  position: relative;
  flex: 0 0 auto;
}
.jsonforms-primevue-cell-error button {
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--p-red-500, #ef4444);
}
.jsonforms-primevue-cell-error [role='tooltip'] {
  position: absolute;
  z-index: 50;
  inset-inline-end: 0;
  bottom: calc(100% + 0.35rem);
  width: max-content;
  max-width: 20rem;
  padding: 0.4rem 0.55rem;
  border-radius: 0.375rem;
  background: var(--p-surface-900, #18181b);
  color: var(--p-surface-0, #fff);
  font-size: 0.75rem;
  white-space: pre-line;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s;
}
.jsonforms-primevue-cell-error:hover [role='tooltip'],
.jsonforms-primevue-cell-error:focus-within [role='tooltip'] {
  opacity: 1;
}
</style>
