<template>
  <ClearableTextField
    :show="clearable && permission.editable && choice.canClear.value"
    restore-focus
    trailing-icon
    @clear="choice.clear"
  >
    <Input
      v-if="permission.readonly && !permission.disabled"
      :id="id"
      :value="choice.selectedText.value"
      :placeholder="options.placeholder"
      :aria-label="accessibleLabel"
      :aria-required="required || undefined"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      :autofocus="options.focus"
      readonly
    />
    <Select
      v-else
      ref="select"
      :id="id"
      :class="inputClass"
      :autofocus="options.focus"
      :placeholder="options.placeholder"
      :status="invalid ? 'error' : undefined"
      :value="choice.selected.value"
      :options="choice.indexed.value"
      :show-search="options.autocomplete === true"
      :filter-option="filterOption"
      :not-found-content="empty"
      style="width: 100%"
      v-bind="nativeProps"
      :disabled="permission.disabled"
      :allow-clear="false"
      @update:value="choice.select"
      @focus="$emit('focus')"
      @blur="$emit('blur')"
    />
  </ClearableTextField>
</template>

<script setup lang="ts">
import { useDropdownChoice } from '@chobantonov/jsonforms-vue-renderer-common';
import { Input, Select } from 'ant-design-vue';
import { computed, toRef, useTemplateRef } from 'vue';
import { determineClearValue } from '../util';
import { useSelectFeedback } from '../util/selectFeedback';
import { useAntdvChoiceSearch } from '../util/choiceSearch';
import ClearableTextField from './ClearableTextField.vue';

type ChoiceTarget = Parameters<typeof useDropdownChoice>[0]['value'];
const props = defineProps<{
  id?: string;
  target: ChoiceTarget;
  options: { placeholder?: string; focus?: boolean; autocomplete?: boolean };
  nativeProps: Record<string, unknown>;
  clearable: boolean;
  inputClass?: string;
  invalid?: boolean;
  required?: boolean;
  label?: string;
  errorId?: string;
}>();
const emit = defineEmits<{ change: [value: unknown]; focus: []; blur: [] }>();
const { choice, permission } = useDropdownChoice(
  toRef(props, 'target'),
  () => [props.nativeProps],
  (value) => emit('change', value),
  determineClearValue(''),
);
const describedBy = computed(() => (props.invalid ? props.errorId : undefined));
const accessibleLabel = computed(() => props.nativeProps['aria-label'] ?? props.label);
useSelectFeedback(
  useTemplateRef('select'),
  () => !!props.invalid,
  () => describedBy.value,
  () => ({ required: props.required, label: accessibleLabel.value }),
);
const { empty, filterOption } = useAntdvChoiceSearch();
</script>
