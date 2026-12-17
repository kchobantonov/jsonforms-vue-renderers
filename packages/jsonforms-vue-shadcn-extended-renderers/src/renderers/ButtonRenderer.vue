<template>
  <div v-if="button.visible" class="jsonforms-shadcn-button-wrapper">
    <Button
      v-bind="componentProps"
      type="button"
      class="jsonforms-shadcn-extended-button"
      :class="{
        'jsonforms-shadcn-button-success': accent === 'success',
        'jsonforms-shadcn-button-warning': accent === 'warning',
      }"
      :style="{ inlineSize: button.fullWidth ? '100%' : undefined }"
      :disabled="!button.enabled || loading || nativeOptions.disabled === true"
      :aria-busy="loading || undefined"
      @click="click"
    >
      <span v-if="button.icon" aria-hidden="true" class="jsonforms-shadcn-extended-button-icon">
        {{ button.icon }}
      </span>
      {{ loading && !iconActionLabel ? `${button.label ?? 'Running'}...` : button.label }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import {
  nativeActionButtonOptions,
  useButtonAction,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { useFormContext } from '../util';
import type { ButtonElement } from './types';
import { mapButtonAppearance } from './buttonColors';

const props = defineProps(rendererProps<ButtonElement>());
const { button, iconActionLabel, loading, click } = useButtonAction(
  props as RendererProps<ButtonElement>,
  useFormContext(),
);
const nativeOptions = computed(() =>
  nativeActionButtonOptions(button.value.uischema.options?.button),
);
const appearance = computed(() => mapButtonAppearance(button.value.color));
const accent = computed(() => {
  const style = appearance.value;
  return nativeOptions.value.variant === undefined && 'accent' in style ? style.accent : undefined;
});
const componentProps = computed(() => {
  return {
    variant: appearance.value.variant,
    size: iconActionLabel.value ? ('icon' as const) : undefined,
    'aria-label': iconActionLabel.value,
    title: iconActionLabel.value,
    ...nativeOptions.value,
  };
});
</script>

<style scoped>
.jsonforms-shadcn-button-wrapper {
  width: 100%;
  margin-block: 0.25rem;
}

.jsonforms-shadcn-extended-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.jsonforms-shadcn-extended-button-icon {
  flex-shrink: 0;
}

.jsonforms-shadcn-button-success {
  border-color: transparent;
  background: #059669;
  color: #fff;
}

.jsonforms-shadcn-button-warning {
  border-color: transparent;
  background: #f59e0b;
  color: #000;
}
</style>
