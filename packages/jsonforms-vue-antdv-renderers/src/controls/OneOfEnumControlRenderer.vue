<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableTextField
        :show="clearable && !isReadonlyDisabled(control) && choice.canClear.value"
        restore-focus
        trailing-icon
        @clear="choice.clear"
      >
        <Select
          :id="inputId(control)"
          :class="styles.control.input"
          :disabled="isReadonlyDisabled(control)"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :status="control.errors ? 'error' : undefined"
          :value="choice.selected.value"
          :options="choice.indexed.value"
          :show-search="appliedOptions.autocomplete === true"
          :filter-option="filterOption"
          :not-found-content="search.empty.value"
          style="width: 100%"
          v-bind="antdvProps('Select')"
          @update:value="choice.select"
          @focus="handleFocus"
          @blur="handleBlur"
          :allow-clear="false"
        />
      </ClearableTextField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ClearableTextField from './ClearableTextField.vue';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useChoiceOptions, useChoiceSearch } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import { Select } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isReadonlyDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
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
} = useAntdvControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));
const choice = useChoiceOptions(control, onChange, clearValue);
const search = useChoiceSearch();
const filterOption = (query: string, option?: { label?: string }) =>
  search.matches(option?.label, query);
</script>
