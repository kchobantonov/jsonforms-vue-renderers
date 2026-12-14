<template>
  <div v-if="button.visible" class="jsonforms-shadcn-button-wrapper">
    <Button
      v-bind="componentProps"
      type="button"
      class="jsonforms-shadcn-extended-button"
      :class="colorClass"
      :style="{ inlineSize: button.fullWidth ? '100%' : undefined }"
      :disabled="!button.enabled || loading"
      :aria-busy="loading || undefined"
      @click="click"
    >
      <span v-if="button.icon" aria-hidden="true" class="jsonforms-shadcn-extended-button-icon">
        {{ button.icon }}
      </span>
      {{ loading ? `${button.label ?? 'Running'}...` : button.label }}
    </Button>
  </div>
</template>

<script setup lang="ts">
import { usePendingEdits } from '@chobantonov/jsonforms-vue-extended-renderers';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { computed, ref } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { useFormContext, useJsonFormsButton } from '../util';
import { type ActionEvent, type ButtonElement } from './types';
import { mapButtonColorToShadcnClass } from './buttonColors';

const props = defineProps(rendererProps<ButtonElement>());
const { button, runScript } = useJsonFormsButton(props as RendererProps<ButtonElement>);
const context = useFormContext();
const loading = ref(false);
const { resolve: resolvePendingEdits } = usePendingEdits();
const colorClass = computed(() => mapButtonColorToShadcnClass(button.value.color));
const componentProps = computed(() => {
  const configured = button.value.uischema.options?.button;
  return configured && typeof configured === 'object' ? configured : {};
});

const click = async (event: MouseEvent) => {
  if (loading.value || !button.value.enabled || !context) return;
  const element = event.currentTarget as Element;
  loading.value = true;
  try {
    if (!(await resolvePendingEdits()) || !button.value.enabled || !button.value.visible) return;
    if (button.value.action !== undefined) {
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
      await runScript(actionEvent);
    }
  } finally {
    loading.value = false;
  }
};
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
</style>
