<template>
  <div
    class="jsonforms-input-adornment-frame"
    :data-adornment-family="family"
    :data-adorned="hasAdornments || undefined"
    :data-invalid="invalid || undefined"
  >
    <InputAdornmentGroup v-if="start.length" :entries="start" edge="start" />
    <div class="jsonforms-input-adornment-editor"><slot /></div>
    <InputAdornmentGroup v-if="end.length" :entries="end" edge="end" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  normalizeInputAdornments,
  type InputAdornmentOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import InputAdornmentGroup from './InputAdornmentGroup.vue';

const props = defineProps<{
  family: 'antdv' | 'shadcn';
  options?: InputAdornmentOptions;
  invalid?: boolean;
}>();
const start = computed(() => normalizeInputAdornments(props.options?.startAdornment));
const end = computed(() => normalizeInputAdornments(props.options?.endAdornment));
const hasAdornments = computed(() => !!(start.value.length || end.value.length));
</script>

<style scoped>
.jsonforms-input-adornment-frame,
.jsonforms-input-adornment-editor {
  display: contents;
}
.jsonforms-input-adornment-frame[data-adorned] {
  --adornment-border: var(
    --jsonforms-shadcn-border,
    color-mix(in srgb, currentColor 26%, transparent)
  );
  --adornment-focus: var(--jsonforms-shadcn-primary, #1677ff);
  display: flex;
  align-items: center;
  gap: 0.25rem;
  min-inline-size: 0;
  border: 1px solid var(--adornment-border);
  border-radius: 0.375rem;
  background: var(--jsonforms-shadcn-field-background, Canvas);
}
[data-adorned][data-adornment-family='antdv'] {
  --adornment-border: var(--ant-color-border, color-mix(in srgb, currentColor 26%, transparent));
  --adornment-focus: var(--ant-color-primary, #1677ff);
  border-radius: var(--ant-border-radius, 0.375rem);
  background: var(--ant-color-bg-container, Canvas);
}
[data-adorned] > .jsonforms-input-adornment-editor {
  display: block;
  flex: 1 1 auto;
  min-inline-size: 3rem;
}
[data-adorned] > [data-adornment-group='start'] {
  padding-inline-start: 0.65rem;
}
[data-adorned] > [data-adornment-group='end'] {
  padding-inline-end: 0.65rem;
}
[data-adorned] > [data-adornment-group] {
  max-inline-size: 35%;
}
[data-adorned]:focus-within {
  outline: 2px solid var(--adornment-focus);
  outline-offset: -1px;
}
[data-adorned][data-invalid] {
  border-color: var(--jsonforms-shadcn-destructive, #ff4d4f);
}
[data-adorned]
  :deep(
    :is(
      input,
      textarea,
      .ant-input-affix-wrapper,
      .ant-input-number,
      .ant-picker,
      .ant-select-selector,
      .jsonforms-shadcn-select-trigger
    )
  ) {
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
}
</style>
