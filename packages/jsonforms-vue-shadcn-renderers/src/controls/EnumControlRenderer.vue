<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="shadcn" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableField
        select
        :show="clearable && choice.canClear.value"
        :disabled="!permission.editable"
        @clear="choice.clear"
      >
        <Input
          v-if="permission.readonly && !permission.disabled"
          :id="inputId(control)"
          :model-value="choice.selectedText.value"
          :placeholder="appliedOptions.placeholder"
          :aria-label="control.label"
          :aria-required="control.required || undefined"
          :aria-invalid="!!control.errors"
          :autofocus="appliedOptions.focus"
          readonly
        />
        <SearchableChoice
          v-else-if="searchable"
          :id="inputId(control)"
          :disabled="permission.disabled"
          :label="control.label"
          :required="control.required"
          :invalid="!!control.errors"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :model-value="choice.selected.value"
          :options="choice.indexed.value"
          @update:model-value="choice.select"
        />
        <Select
          v-else
          :model-value="choice.selected.value"
          v-bind="native"
          :disabled="permission.disabled"
          :required="control.required || native.required === true"
          @update:model-value="choice.select"
        >
          <SelectTrigger
            :id="inputId(control)"
            class="jsonforms-shadcn-select-trigger"
            :aria-label="control.label"
            :aria-invalid="!!control.errors"
            v-bind="shadcnProps('SelectTrigger')"
            :disabled="permission.disabled"
          >
            <SelectValue :placeholder="appliedOptions.placeholder ?? 'Select...'" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="option in choice.indexed.value"
              :key="String(option.value)"
              :value="option.value"
            >
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </ClearableField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useDropdownChoice } from '@chobantonov/jsonforms-vue-renderer-common';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumControl,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId } from './common';
import { computed } from 'vue';

import SearchableChoice from './SearchableChoice.vue';

const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const useChoice = props.oneOf ? useJsonFormsOneOfEnumControl : useJsonFormsEnumControl;
const clearValue = determineClearValue('');
const { control, clearable, appliedOptions, shadcnProps, controlWrapper, onChange, styles } =
  useShadcnControl(useChoice(props as RendererProps<ControlElement>));
const searchable = computed(() => appliedOptions.value.autocomplete === true);
const native = computed(() => shadcnProps(searchable.value ? 'ComboboxRoot' : 'SelectRoot'));
const { choice, permission } = useDropdownChoice(
  control,
  () => (searchable.value ? [native.value] : [native.value, shadcnProps('SelectTrigger')]),
  onChange,
  clearValue,
);
</script>
