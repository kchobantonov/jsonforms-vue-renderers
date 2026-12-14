<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="shadcn" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableField
        select
        :show="clearable && choice.canClear.value"
        :disabled="isDisabled(control)"
        @clear="choice.clear"
      >
        <SearchableChoice
          v-if="appliedOptions.autocomplete === true"
          :id="inputId(control)"
          :disabled="isDisabled(control)"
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
          :disabled="isDisabled(control)"
          v-bind="shadcnProps('SelectRoot')"
          @update:model-value="choice.select"
        >
          <SelectTrigger
            :id="inputId(control)"
            class="jsonforms-shadcn-select-trigger"
            :aria-invalid="!!control.errors"
            v-bind="shadcnProps('SelectTrigger')"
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
import { useChoiceOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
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
import { inputId, isDisabled } from './common';

import SearchableChoice from './SearchableChoice.vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { control, clearable, appliedOptions, shadcnProps, controlWrapper, onChange, styles } =
  useShadcnControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));
const choice = useChoiceOptions(control, onChange, clearValue);
</script>
