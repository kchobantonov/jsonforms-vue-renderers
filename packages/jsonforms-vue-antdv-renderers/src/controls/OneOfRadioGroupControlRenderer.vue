<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField
      :show="clearable && !isReadonlyDisabled(control) && choice.canClear.value"
      restore-focus
      @clear="choice.clear"
    >
      <RadioGroup
        :id="inputId(control)"
        :class="styles.control.input"
        :disabled="isReadonlyDisabled(control)"
        :autofocus="appliedOptions.focus"
        role="radiogroup"
        :aria-label="control.label"
        :aria-orientation="orientation"
        :style="{
          display: 'flex',
          flexWrap: 'wrap',
          flexDirection: orientation === 'vertical' ? 'column' : 'row',
        }"
        :status="control.errors ? 'error' : undefined"
        :value="choice.selected.value"
        :options="choice.indexed.value"
        v-bind="antdvProps('RadioGroup')"
        @update:value="choice.select"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </ClearableTextField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ClearableTextField from './ClearableTextField.vue';
import {
  resolveChoiceOrientation,
  useChoiceOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import { Radio } from 'ant-design-vue';
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId, isReadonlyDisabled } from './common';

import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const RadioGroup = Radio.Group;
const {
  control,
  appliedOptions,
  clearable,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>));
const choice = useChoiceOptions(control, onChange);
const orientation = computed(() =>
  resolveChoiceOrientation(control.value.uischema.options, control.value.config),
);
</script>
