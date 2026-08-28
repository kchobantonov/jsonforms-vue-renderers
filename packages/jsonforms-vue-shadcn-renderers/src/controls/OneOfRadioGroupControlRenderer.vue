<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <RadioGroup
      class="jsonforms-shadcn-radio-group"
      :model-value="control.data"
      :disabled="isDisabled(control)"
      v-bind="shadcnProps('RadioGroupRoot')"
      @update:model-value="onChange"
    >
      <label
        v-for="option in options"
        :key="String(option.value)"
        class="jsonforms-shadcn-radio-row"
      >
        <RadioGroupItem
          :value="option.value"
          class="jsonforms-shadcn-radio"
          :disabled="isDisabled(control)"
        />
        {{ option.label }}
      </label>
    </RadioGroup>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { RadioGroup, RadioGroupItem } from '@jsonforms-vue-shadcn-ui/radio-group';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { control, appliedOptions, shadcnProps, controlWrapper, onChange, styles } = useShadcnControl(
  useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>),
);
const options = computed(() => enumOptions(control.value));
</script>
