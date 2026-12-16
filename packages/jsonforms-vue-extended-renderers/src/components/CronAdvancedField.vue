<template>
  <CronPickerInput
    :widget="widget"
    :value="input.value.value"
    :disabled="!editor.editable.value"
    :clearable="editor.clearAllowed.value"
    :clear-label="clearLabel"
    v-bind="input.events"
    @change="editor.changeField(field, $event)"
    @clear="clear"
  />
</template>

<script setup lang="ts">
import { computed, onScopeDispose, watch } from 'vue';
import type { CronField } from '../core/cron';
import { useScheduleText } from '../util/pickerPermissions';
import type { useCronInput } from '../util/useCronInput';
import CronPickerInput, { type CronInputWidget } from './CronPickerInput.vue';

const props = defineProps<{
  field: CronField;
  value: string;
  editor: ReturnType<typeof useCronInput>;
  widget?: CronInputWidget;
  clearLabel: string;
}>();
const emit = defineEmits<{ cleared: [] }>();
const input = useScheduleText(
  computed(() => ({ path: props.field, data: props.value })),
  computed(() => props.editor.editable.value && props.editor.open.value),
  () => props.value,
  () => {},
  (value) => props.editor.changeField(props.field, value),
);

watch(
  () => input.draftText.value !== undefined,
  (active) => props.editor.setFieldComposition(props.field, active),
  { flush: 'sync' },
);
onScopeDispose(() => props.editor.setFieldComposition(props.field, false));

function clear() {
  if (!props.editor.clearAllowed.value) return;
  input.cancelComposition();
  props.editor.changeField(props.field, '');
  emit('cleared');
}
</script>
