<template>
  <div v-if="button.visible" class="jsonforms-shadcn-button-wrapper">
    <button
      type="button"
      class="jsonforms-shadcn-button"
      :class="buttonClass"
      :disabled="!button.enabled || loading"
      @click="click"
    >
      <span v-if="button.icon" class="jsonforms-shadcn-button-icon">{{ button.icon }}</span>
      {{ loading ? `${button.label ?? 'Running'}...` : button.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { computed, ref } from 'vue';
import { useFormContext, useJsonFormsButton } from '../util';
import { AsyncFunction, type ActionEvent, type ButtonElement } from './types';

const props = defineProps(rendererProps<ButtonElement>());
const { button } = useJsonFormsButton(props as RendererProps<ButtonElement>);
const context = useFormContext();
const loading = ref(false);
const buttonClass = computed(() => ({
  'jsonforms-shadcn-button-primary':
    button.value.color === 'primary' || button.value.color === 'success',
  'jsonforms-shadcn-button-danger': button.value.color === 'error',
}));

const click = async (event: MouseEvent) => {
  if (loading.value || !button.value.enabled || !context) return;
  loading.value = true;
  try {
    const element = event.currentTarget as Element;
    if (button.value.action) {
      await context.value.fireActionEvent?.(
        button.value.action,
        button.value.params,
        element,
      );
    } else if (button.value.script) {
      const actionEvent: ActionEvent = {
        action: '',
        context: context.value,
        params: button.value.params ? { ...button.value.params } : {},
        $el: element,
      };
      await new AsyncFunction(button.value.script).call(actionEvent);
    }
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.jsonforms-shadcn-button-wrapper {
  margin-block: 0.25rem;
}

.jsonforms-shadcn-button-icon {
  margin-inline-end: 0.35rem;
}
</style>
