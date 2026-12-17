<template>
  <div
    ref="field"
    data-jsonforms-clearable
    class="jsonforms-shadcn-clearable-field group relative w-full"
    :class="{
      'jsonforms-shadcn-clearable-field-select': select,
      'jsonforms-shadcn-clearable-choice-group': radio || checkbox,
    }"
    :tabindex="choiceGroup ? -1 : undefined"
  >
    <slot />
    <Button
      v-if="show && !disabled"
      data-jsonforms-text-clear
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
import { computed, nextTick, ref } from 'vue';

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
const choiceGroup = computed(() => props.checkbox || props.radio);

function groupFocusTarget() {
  const role = props.radio ? 'radio' : 'checkbox';
  const enabled = `[role="${role}"]:not(:disabled, [aria-disabled="true"])`;
  const root = field.value;
  return (
    root?.querySelector<HTMLElement>(`${enabled}[aria-checked="true"]`) ??
    root?.querySelector<HTMLElement>(enabled) ??
    root
  );
}

async function restoreGroupFocus(target?: HTMLElement | null) {
  await nextTick();
  if (target?.isConnected && !target.matches(':disabled, [aria-disabled="true"]')) return;
  groupFocusTarget()?.focus();
}

function clear() {
  const input =
    field.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'input:not([type="hidden"]), textarea',
    ) ?? null;
  if (props.select) {
    field.value?.querySelector<HTMLElement>('[role="combobox"], select')?.focus();
    emit('clear', input);
    return;
  }
  const target = choiceGroup.value ? groupFocusTarget() : props.restoreFocus ? input : null;
  target?.focus();
  emit('clear', input);
  if (choiceGroup.value) void restoreGroupFocus(target);
}
</script>

<style scoped>
.jsonforms-shadcn-clearable-choice-group
  :deep(:is([role='radiogroup'], [role='group'][aria-orientation])) {
  padding-inline-end: 2rem;
}
</style>
