<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField
      :show="clearable && model.canClear.value"
      restore-focus
      @clear="model.clear"
    >
      <Input
        v-if="control.readonly && !isReadonlyInputDisabled(control)"
        :id="inputId(control)"
        :class="styles.control.input"
        :value="model.selectedText.value"
        :placeholder="appliedOptions.placeholder"
        :aria-label="control.label"
        :aria-required="control.required || undefined"
        :aria-invalid="invalid"
        :aria-describedby="describedBy"
        :autofocus="appliedOptions.focus"
        :status="invalid ? 'error' : undefined"
        readonly
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <Select
        v-else
        ref="select"
        :id="inputId(control)"
        :class="styles.control.input"
        :disabled="isReadonlyDisabled(control)"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :status="invalid ? 'error' : undefined"
        :value="model.selected.value"
        :options="model.options.value"
        :show-search="appliedOptions.autocomplete === true"
        :filter-option="filterOption"
        :not-found-content="empty"
        mode="multiple"
        style="width: 100%"
        v-bind="antdvProps('Select')"
        @update:value="model.update"
        @focus="handleFocus"
        @blur="handleBlur"
        :allow-clear="false"
      />
    </ClearableTextField>
    <ArrayChoiceFeedback :id="feedbackId" :entries="entries" />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { Input, Select } from 'ant-design-vue';
import { useTemplateRef } from 'vue';
import { useAntdvChoiceSearch } from '../util/choiceSearch';
import { useSelectFeedback } from '../util/selectFeedback';
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  isReadonlyInputDisabled,
  useArrayChoiceFeedback,
  useMultiSelectChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useAntdvControl } from '../util';
import ClearableTextField from './ClearableTextField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isReadonlyDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control);
const model = useMultiSelectChoices(control, appliedOptions, onChange, () => props.schema);
useSelectFeedback(
  useTemplateRef('select'),
  () => invalid.value,
  () => describedBy.value,
  () => ({
    required: control.value.required,
    label: antdvProps('Select')['aria-label'] ?? control.value.label,
  }),
);
const { empty, filterOption } = useAntdvChoiceSearch();
</script>
