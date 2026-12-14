<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField
      :show="clearable && model.canClear.value"
      restore-focus
      @clear="model.clear"
    >
      <Select
        ref="select"
        :id="inputId(control)"
        :class="styles.control.input"
        :disabled="isReadonlyDisabled(control)"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :status="invalid ? 'error' : undefined"
        :value="model.selected.value"
        :options="model.options.value"
        :aria-label="control.label"
        :show-search="appliedOptions.autocomplete === true"
        :filter-option="filterOption"
        :not-found-content="search.empty.value"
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
import { Select } from 'ant-design-vue';
import { useTemplateRef, watchPostEffect } from 'vue';
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useArrayChoiceFeedback,
  useMultiSelectChoices,
  useChoiceSearch,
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
const model = useMultiSelectChoices(control, appliedOptions, onChange);
const select = useTemplateRef('select');
watchPostEffect((onCleanup) => {
  const root = select.value?.$el as HTMLElement | undefined;
  const input = root?.querySelector<HTMLInputElement>('input[role="combobox"]');
  if (!input) return;
  // Ant Select forwards these attributes to its wrapper rather than the input.
  input.setAttribute('aria-invalid', String(invalid.value));
  const id = describedBy.value;
  if (!id) return;

  const updateDescription = (add: boolean) => {
    const ids = (input.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter((current) => current && current !== id);
    if (add) ids.push(id);
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  };

  updateDescription(true);
  onCleanup(() => updateDescription(false));
});
const search = useChoiceSearch();
const filterOption = (query: string, option?: { label?: string }) =>
  search.matches(option?.label, query);
</script>
