<template>
  <div
    ref="field"
    data-jsonforms-clearable
    class="jsonforms-antdv-clearable-text"
    :class="{ 'has-clear': show, multiline, 'trailing-icon': trailingIcon }"
    :tabindex="restoreFocus ? -1 : undefined"
    @change.capture="ignoreChangeDuringUnmount"
  >
    <slot />
    <Button
      v-if="show"
      data-jsonforms-text-clear
      class="jsonforms-antdv-text-clear"
      :class="{ 'show-clear-on-touch': !restoreFocus && !trailingIcon }"
      size="small"
      type="text"
      html-type="button"
      :aria-label="label"
      @mousedown.prevent
      @click="clear"
    >
      <template #icon><CloseCircleFilled aria-hidden="true" /></template>
    </Button>
  </div>
</template>

<script setup lang="ts">
import { CloseCircleFilled } from '@ant-design/icons-vue';
import { useTranslator } from '@jsonforms/vue';
import { Button } from 'ant-design-vue';
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';

const props = defineProps<{
  show: boolean;
  multiline?: boolean;
  trailingIcon?: boolean;
  restoreFocus?: boolean;
  clearLabel?: string;
}>();
const emit = defineEmits<{ clear: [HTMLInputElement | HTMLTextAreaElement | null] }>();
const field = ref<HTMLDivElement>();
const t = useTranslator();
const label = computed(() => props.clearLabel ?? t.value('control.clearValue', 'Clear value'));
let unmounting = false;
onBeforeUnmount(() => {
  unmounting = true;
});

function ignoreChangeDuringUnmount(event: Event) {
  // Removing a focused input can emit change after Ant Design Vue has released its input ref.
  if (unmounting) event.stopPropagation();
}

function clearTarget() {
  return (
    field.value?.querySelector<HTMLInputElement>(
      'input:is([type="radio"], [type="checkbox"]):checked:not(:disabled)',
    ) ??
    field.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'input:not([type="hidden"], :disabled), textarea:not(:disabled)',
    ) ??
    null
  );
}

async function restoreFocusAfterUpdate(input: ReturnType<typeof clearTarget>) {
  await nextTick();
  if (input?.isConnected && !input.matches(':disabled')) return;
  (clearTarget() ?? field.value)?.focus();
}

function clear() {
  const input = clearTarget();
  if (props.restoreFocus) (input ?? field.value)?.focus();
  emit('clear', input);
  if (props.restoreFocus) void restoreFocusAfterUpdate(input);
}
</script>

<style scoped>
.jsonforms-antdv-clearable-text {
  position: relative;
  min-inline-size: 0;
}
.has-clear :deep(.ant-input:not(.ant-input-affix-wrapper .ant-input)),
.has-clear :deep(.ant-input-affix-wrapper),
.has-clear :deep(.ant-select-single .ant-select-selector),
.has-clear :deep(.ant-select-multiple .ant-select-selector),
.has-clear :deep([role='radiogroup']),
.has-clear :deep([role='group'][aria-orientation]) {
  padding-inline-end: 2rem;
}
.has-clear :deep(.ant-select-single .ant-select-selection-search) {
  inset-inline-end: 2rem;
}
.has-clear.trailing-icon :deep(.ant-picker-input > input) {
  padding-inline-end: 1.5rem;
}
.trailing-icon .jsonforms-antdv-text-clear {
  inset-inline-end: 1.75rem;
}
.has-clear.trailing-icon :deep(.ant-select-single .ant-select-selector) {
  padding-inline-end: 3rem;
}
.has-clear.trailing-icon :deep(.ant-select-single .ant-select-selection-search) {
  inset-inline-end: 3rem;
}
.jsonforms-antdv-text-clear {
  position: absolute;
  z-index: 2;
  inset-inline-end: 0.25rem;
  inset-block-start: 50%;
  transform: translateY(-50%);
  opacity: 0;
  pointer-events: none;
}
.multiline .jsonforms-antdv-text-clear {
  inset-block-start: 0.25rem;
  transform: none;
}
.jsonforms-antdv-clearable-text:focus-within .jsonforms-antdv-text-clear,
.jsonforms-antdv-clearable-text:hover .jsonforms-antdv-text-clear {
  opacity: 1;
  pointer-events: auto;
}
@media (hover: none) {
  .show-clear-on-touch {
    opacity: 1;
    pointer-events: auto;
  }
}
</style>
