<template>
  <div v-if="button.visible" class="jsonforms-primevue-button-wrapper">
    <Button
      type="button"
      :label="loading ? `${button.label ?? 'Running'}…` : button.label"
      :icon="button.icon"
      :severity="severity"
      :loading="loading"
      :disabled="!button.enabled || loading"
      @click="click"
    />
  </div>
</template>

<script setup lang="ts">
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import Button from 'primevue/button';
import { computed, ref } from 'vue';
import { useFormContext, useJsonFormsButton } from './composition';
import { AsyncFunction, type ActionEvent, type ButtonElement } from './types';

const props = defineProps(rendererProps<ButtonElement>());
const { button } = useJsonFormsButton(props as RendererProps<ButtonElement>);
const context = useFormContext();
const loading = ref(false);
const severity = computed(() => {
  const colors = {
    primary: undefined,
    secondary: 'secondary',
    alternative: 'contrast',
    success: 'success',
    warning: 'warn',
    error: 'danger',
  } as const;
  const color = button.value.color as keyof typeof colors | undefined;
  return color ? colors[color] : undefined;
});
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
.jsonforms-primevue-button-wrapper {
  margin-block: 0.25rem;
}
</style>
