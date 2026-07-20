<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
    inline-label
  >
    <Checkbox
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :required="control.required"
      :invalid="!!control.errors"
      :model-value="control.data"
      :indeterminate="control.data === undefined"
      :binary="true"
      v-bind="primevueProps('Checkbox')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </control-wrapper>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, defineComponent } from 'vue';
import Checkbox from 'primevue/checkbox';
import { usePrimeVueControl } from '../util';
import { default as ControlWrapper } from './ControlWrapper.vue';

const controlRenderer = defineComponent({
  name: 'boolean-control-renderer',
  components: {
    Checkbox,
    ControlWrapper,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const input = usePrimeVueControl(useJsonFormsControl(props));
    const booleanAppliedOptions = computed<Record<string, any>>(() => ({
      ...input.appliedOptions.value,
      hideLabel:
        input.appliedOptions.value.hideCheckboxLabel ||
        input.appliedOptions.value.hideLabel,
    }));

    return {
      ...input,
      appliedOptions: booleanAppliedOptions,
    };
  },
});

export default controlRenderer;
</script>
