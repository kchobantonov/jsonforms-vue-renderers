<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      radio
      :show="clearable && choice.canClear.value"
      :disabled="isDisabled(control)"
      @clear="choice.clear"
    >
      <RadioGroup
        class="jsonforms-shadcn-radio-group"
        :aria-label="control.label"
        :orientation="orientation"
        :model-value="choice.selected.value"
        :disabled="isDisabled(control)"
        v-bind="shadcnProps('RadioGroupRoot')"
        @update:model-value="choice.select"
      >
        <label
          v-for="option in choice.indexed.value"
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
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ClearableField from './ClearableField.vue';
import {
  resolveChoiceOrientation,
  useChoiceOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import { RadioGroup, RadioGroupItem } from '@jsonforms-vue-shadcn-ui/radio-group';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isDisabled } from './common';

import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const { control, clearable, appliedOptions, shadcnProps, controlWrapper, onChange, styles } =
  useShadcnControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));
const choice = useChoiceOptions(control, onChange);
const orientation = computed(() =>
  resolveChoiceOrientation(control.value.uischema.options, control.value.config),
);
</script>
