<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <RadioButtonGroup
      :id="control.id + '-input'"
      :autofocus="appliedOptions.focus"
      :disabled="!control.enabled"
      :invalid="!!control.errors"
      @focus="handleFocus"
      @blur="handleBlur"
      :style="radioGroupStyle"
      v-bind="primevueProps('RadioButtonGroup')"
      :model-value="control.data"
      @update:model-value="onChange"
    >
      <RadioButton
        v-for="o in control.options"
        :key="o.value"
        :value="o.value"
        :label="o.label"
        v-bind="primevueProps(`RadioButton[${o.value}]`)"
      />
    </RadioButtonGroup>
  </control-wrapper>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import RadioButtonGroup from 'primevue/radiobuttongroup';
import RadioButton from 'primevue/radiobutton';
import ControlWrapper from './ControlWrapper.vue';
import { usePrimeVueControl } from '../util';

const controlRenderer = defineComponent({
  name: 'oneof-radio-group-control-renderer',
  components: {
    ControlWrapper,
    RadioButtonGroup,
    RadioButton,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    return {
      ...usePrimeVueControl(useJsonFormsOneOfEnumControl(props)),
      radioGroupStyle: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      },
    };
  },
});

export default controlRenderer;
</script>
