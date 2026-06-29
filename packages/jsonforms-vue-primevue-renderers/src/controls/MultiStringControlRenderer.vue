<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <Textarea
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :required="control.required"
      :invalid="!!control.errors"
      :maxlength="appliedOptions.restrict ? control.schema.maxLength : undefined"
      :rows="
        appliedOptions.trim && control.schema.maxLength !== undefined ? control.schema.maxLength : 3
      "
      fluid
      :model-value="control.data"
      v-bind="primevueProps('Textarea')"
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
import Textarea from 'primevue/textarea'
import { determineClearValue, usePrimeVueControl } from '../util'
import { default as ControlWrapper } from './ControlWrapper.vue'
import { DisabledIconFocus } from './directives'

const controlRenderer = defineComponent({
  name: 'multi-string-control-renderer',
  components: {
    ControlWrapper,
    Textarea
  },
  directives: {
    DisabledIconFocus
  },
  props: {
    ...rendererProps<ControlElement>()
  },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('')
    return usePrimeVueControl(useJsonFormsControl(props), (value) => value || clearValue, 300)
  }
})

export default controlRenderer
</script>
