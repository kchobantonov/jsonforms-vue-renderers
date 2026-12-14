<template>
  <div class="jsonforms-shadcn-cell" :class="{ 'jsonforms-shadcn-cell-invalid': hasErrors }">
    <div class="jsonforms-shadcn-cell-control"><slot /></div>
    <Popover v-if="hasErrors && usesPopover" v-model:open="expanded">
      <PopoverTrigger as-child>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          :aria-label="label"
          class="jsonforms-shadcn-cell-error-button"
          @click.stop
        >
          <CircleAlertIcon aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent :aria-label="label">
        <strong v-if="multiple">{{ summary }}</strong>
        <CellErrorSummary :errors="errors" />
      </PopoverContent>
    </Popover>
    <Tooltip v-else-if="hasErrors">
      <TooltipTrigger>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          :aria-label="label"
          class="jsonforms-shadcn-cell-error-button"
          @click.stop
        >
          <CircleAlertIcon aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{{ errors }}</TooltipContent>
    </Tooltip>
  </div>
</template>

<script setup lang="ts">
import { CircleAlertIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
import {
  CellErrorSummary,
  useCellErrorFeedback,
} from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps<{ errors?: string; errorCount?: number }>();
const { hasErrors, usesPopover, multiple, expanded, summary, label } = useCellErrorFeedback(props);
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
  color: var(--jsonforms-shadcn-danger, #dc2626);
}
</style>
