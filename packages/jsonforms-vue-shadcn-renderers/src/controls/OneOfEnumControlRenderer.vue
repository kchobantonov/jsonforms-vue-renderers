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
      <SelectRoot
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
        <SelectPortal>
          <SelectContent class="jsonforms-shadcn-select-content">
            <SelectViewport>
              <SelectItem
                v-for="option in options"
                :key="String(option.value)"
                :value="option.value"
                class="jsonforms-shadcn-select-item"
              >
                <SelectItemText>{{ option.label }}</SelectItemText>
              </SelectItem>
            </SelectViewport>
          </SelectContent>
        </SelectPortal>
      </SelectRoot>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui';
import { computed } from 'vue';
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
