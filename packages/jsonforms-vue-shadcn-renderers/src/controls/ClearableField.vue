<template>
  <div
    ref="field"
    class="jsonforms-shadcn-clearable-field group relative w-full"
    :class="{
      'jsonforms-shadcn-clearable-field-select': select,
      'jsonforms-shadcn-clearable-choice-group': radio || checkbox,
    }"
    :tabindex="checkbox ? -1 : undefined"
  >
    <slot />
    <Button
      v-if="show && !disabled"
      type="button"
      variant="ghost"
      size="icon-xs"
      class="jsonforms-shadcn-clear-button"
      :aria-label="clearLabel ?? t('control.clearValue', 'Clear value')"
      @mousedown.prevent
      @click="clear"
    >
      <XIcon aria-hidden="true" />
    </Button>
    <slot name="after" />
  </div>
</template>

<script setup lang="ts">
import { XIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { useTranslator } from '@jsonforms/vue';
import { nextTick, ref } from 'vue';

const props = defineProps<{
  show: boolean;
  disabled?: boolean;
  select?: boolean;
  radio?: boolean;
  checkbox?: boolean;
  restoreFocus?: boolean;
  clearLabel?: string;
}>();
const t = useTranslator();
const emit = defineEmits<{ clear: [HTMLInputElement | HTMLTextAreaElement | null] }>();
const field = ref<HTMLDivElement>();
async function clear() {
  const input =
    field.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'input:not([type="hidden"]), textarea',
    ) ?? null;
  let checkbox: HTMLElement | null | undefined;
  if (props.select) {
    field.value?.querySelector<HTMLElement>('[role="combobox"], select')?.focus();
  } else if (props.radio) {
    (
      field.value?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ??
      field.value?.querySelector<HTMLElement>('[role="radio"]')
    )?.focus();
  } else if (props.checkbox) {
    checkbox =
      field.value?.querySelector<HTMLElement>(
        '[role="checkbox"][aria-checked="true"]:not(:disabled)',
      ) ?? field.value?.querySelector<HTMLElement>('[role="checkbox"]:not(:disabled)');
    (checkbox ?? field.value)?.focus();
  } else if (props.restoreFocus) input?.focus();
  emit('clear', input);
  if (checkbox) {
    await nextTick();
    if (checkbox.matches(':disabled')) field.value?.focus();
  }
}
</script>

<style scoped>
.jsonforms-shadcn-clearable-choice-group
  :deep(:is([role='radiogroup'], [role='group'][aria-orientation])) {
  padding-inline-end: 2rem;
}
</style>
