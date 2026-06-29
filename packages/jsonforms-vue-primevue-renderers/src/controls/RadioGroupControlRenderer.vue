<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <RadioButtonGroup
      :id="control.id + '-input'"
      :model-value="control.data"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :required="control.required"
      :invalid="!!control.errors"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
      v-bind="primevueProps('RadioButtonGroup')"
      v-disabled-icon-focus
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
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import RadioButton from 'primevue/radiobutton';
import RadioButtonGroup from 'primevue/radiobuttongroup';
import { defineComponent } from 'vue';
import { usePrimeVueControl } from '../util';
import { default as ControlWrapper } from './ControlWrapper.vue';
import { DisabledIconFocus } from './directives';

const controlRenderer = defineComponent({
  name: 'radio-group-control-renderer',
  components: {
    ControlWrapper,
    RadioButtonGroup,
    RadioButton,
  },
  directives: {
    DisabledIconFocus,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    return usePrimeVueControl(useJsonFormsEnumControl(props));
  },
});

export default controlRenderer;
</script>
