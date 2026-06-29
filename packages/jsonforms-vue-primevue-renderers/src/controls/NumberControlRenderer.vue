<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <InputNumber
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :step="step"
      :required="control.required"
      :invalid="!!control.errors"
      :model-value="control.data"
      :maxFractionDigits="precision"
      fluid
      v-bind="primevueProps('InputNumber')"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </control-wrapper>
</template>

<script lang="ts">
import { type ControlElement } from '@jsonforms/core'
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue'
import { defineComponent } from 'vue'
import InputNumber from 'primevue/inputnumber'
import { determineClearValue, usePrimeVueControl } from '../util'
import { default as ControlWrapper } from './ControlWrapper.vue'
import { DisabledIconFocus } from './directives'

const controlRenderer = defineComponent({
  name: 'number-control-renderer',
  components: {
    ControlWrapper,
    InputNumber
  },
  directives: {
    DisabledIconFocus
  },
  props: {
    ...rendererProps<ControlElement>()
  },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue(0)
    const adaptValue = (value: any) => (value === null ? clearValue : value)
    const input = usePrimeVueControl(useJsonFormsControl(props), adaptValue)

    return { ...input, adaptValue }
  },
  computed: {
    step(): number {
      const options: any = this.appliedOptions
      return options.step ?? 0.1
    },
    precision(): number | undefined {
      if (!this.step || Number.isInteger(this.step)) return undefined
      // Handle scientific notation and float imprecision
      const stepStr = this.step.toString()
      if (stepStr.indexOf('e-') > -1) {
        // Handle cases like 1e-3
        return parseInt(stepStr.split('e-')[1], 10)
      }
      const fraction = stepStr.split('.')[1]
      return fraction ? fraction.length : undefined
    }
  }
})

export default controlRenderer
</script>
