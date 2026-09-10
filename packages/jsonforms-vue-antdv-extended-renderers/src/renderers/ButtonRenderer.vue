<template>
  <div v-if="button.visible" class="jsonforms-antdv-button-wrapper">
    <Button
      :type="buttonType"
      :danger="danger"
      :loading="loading"
      :disabled="!button.enabled || loading"
      @click="click"
    >
      <span v-if="button.icon" class="jsonforms-antdv-button-icon">{{ button.icon }}</span>
      {{ loading ? `${button.label ?? 'Running'}...` : button.label }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { Button } from 'ant-design-vue';
import { computed, ref } from 'vue';
import { useFormContext, useJsonFormsButton } from '../util';
import { AsyncFunction, type ActionEvent, type ButtonElement } from './types';

const props = defineProps(rendererProps<ButtonElement>());
const { button } = useJsonFormsButton(props as RendererProps<ButtonElement>);
const context = useFormContext();
const loading = ref(false);
const buttonType = computed(() => {
  const color = button.value.color;
  if (color === 'primary' || color === 'success') return 'primary';
  if (color === 'alternative') return 'dashed';
  return 'default';
});
const danger = computed(() => button.value.color === 'error');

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
        button.value.uischema,
      );
    } else if (button.value.script) {
      const actionEvent: ActionEvent = {
        action: '',
        context: context.value,
        params: button.value.params ? { ...button.value.params } : {},
        $el: element,
        element: button.value.uischema,
      };
      await new AsyncFunction(button.value.script).call(actionEvent);
    }
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.jsonforms-antdv-button-wrapper {
  margin-block: 0.25rem;
}

.jsonforms-antdv-button-icon {
  margin-inline-end: 0.35rem;
}
</style>
