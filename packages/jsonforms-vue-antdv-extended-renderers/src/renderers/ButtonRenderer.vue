<template>
  <div v-if="button.visible" class="jsonforms-antdv-button-wrapper">
    <Button
      v-bind="appearance"
      html-type="button"
      :block="button.fullWidth"
      :aria-label="iconActionLabel"
      :title="iconActionLabel"
      :loading="loading"
      :aria-busy="loading || undefined"
      :disabled="!button.enabled || loading"
      @click="click"
    >
      <template v-if="button.icon && !loading" #icon>
        <span aria-hidden="true">{{ button.icon }}</span>
      </template>
      {{ loading && !iconActionLabel ? `${button.label ?? 'Running'}...` : button.label }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import {
  toButtonSemanticColor,
  useButtonAction,
  type ButtonSemanticColor,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { Button } from 'ant-design-vue';
import { computed } from 'vue';
import { useFormContext } from '../util';
import type { ButtonElement } from './types';

const props = defineProps(rendererProps<ButtonElement>());
const { button, iconActionLabel, loading, click } = useButtonAction(
  props as RendererProps<ButtonElement>,
  useFormContext(),
);
const colors = {
  primary: { type: 'primary' },
  secondary: { type: 'default' },
  alternative: { type: 'dashed' },
  success: { type: 'primary' },
  warning: { type: 'default', danger: true },
  error: { type: 'primary', danger: true },
} as const satisfies Record<ButtonSemanticColor, { type: string; danger?: boolean }>;
const appearance = computed(() => colors[toButtonSemanticColor(button.value.color) ?? 'secondary']);
</script>

<style scoped>
.jsonforms-antdv-button-wrapper {
  margin-block: 0.25rem;
}
</style>
