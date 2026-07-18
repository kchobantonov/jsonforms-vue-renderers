<template>
  <div class="jsonforms-shadcn-cell" :class="{ 'jsonforms-shadcn-cell-invalid': hasErrors }">
    <div class="jsonforms-shadcn-cell-control"><slot /></div>
    <Tooltip v-if="hasErrors">
      <TooltipTrigger>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          :aria-label="`Validation error: ${errors}`"
          class="jsonforms-shadcn-cell-error-button"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{{ errors }}</TooltipContent>
    </Tooltip>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Button } from '../components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip';
const props = defineProps<{ errors?: string }>();
const hasErrors = computed(() => !!props.errors?.trim());
</script>

<style scoped>
.jsonforms-shadcn-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.375rem;
}
.jsonforms-shadcn-cell-control {
  min-width: 0;
  flex: 1;
}
.jsonforms-shadcn-cell-invalid :deep(input),
.jsonforms-shadcn-cell-invalid :deep(select),
.jsonforms-shadcn-cell-invalid :deep([data-slot='select-trigger']) {
  border-color: var(--jsonforms-shadcn-danger, #dc2626);
}
.jsonforms-shadcn-cell-error-button {
  display: inline-grid;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--jsonforms-shadcn-danger, #dc2626);
}
.jsonforms-shadcn-cell-error-button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.jsonforms-shadcn-cell-error-button svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}
</style>
