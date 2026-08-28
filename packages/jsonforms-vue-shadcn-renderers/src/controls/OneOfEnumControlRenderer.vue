<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      select
      :show="
        clearable && control.data !== undefined && control.data !== null && control.data !== ''
      "
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <Select
        :model-value="control.data"
        :disabled="isDisabled(control)"
        v-bind="shadcnProps('SelectRoot')"
        @update:model-value="onChange"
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
          <SelectItem v-for="option in options" :key="String(option.value)" :value="option.value">
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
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
import { enumOptions, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { control, clearable, appliedOptions, shadcnProps, controlWrapper, onChange, styles } =
  useShadcnControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>), (value) =>
    value === null ? clearValue : value,
  );
const options = computed(() => enumOptions(control.value));
</script>
