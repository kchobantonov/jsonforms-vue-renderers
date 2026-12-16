<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorInput.error || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="shadcn"
      :options="colorInput.textEntry ? appliedOptions : undefined"
      :invalid="!!colorInput.error || !!control.errors"
    >
      <div class="jsonforms-color-field">
        <SharedColorPicker
          :label="control.label"
          :id="colorInput.textEntry ? undefined : `${control.id}-input`"
          v-bind="colorInput.picker"
          :clearable="clearable && !!colorInput.text"
          @change="colorInput.changeColor"
          @clear="colorInput.clear"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <ClearableField
          v-if="colorInput.textEntry"
          class="jsonforms-color-text"
          :show="clearable && !!colorInput.text"
          :disabled="!colorInput.editable"
          @clear="colorInput.clear"
        >
          <Input
            :id="`${control.id}-input`"
            :model-value="colorInput.text"
            :disabled="colorInput.inputDisabled"
            :readonly="control.readonly"
            :placeholder="colorInput.placeholder"
            v-bind="shadcnProps('input')"
            :aria-invalid="!!colorInput.error || !!control.errors"
            :class="styles.control.input"
            :required="control.required"
            @update:model-value="colorInput.changeText(String($event))"
            @focus="handleFocus"
            @blur="flushAndBlur"
          />
        </ClearableField>
      </div>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import {
  InputAdornmentFrame,
  SharedColorPicker,
  useColorInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ClearableField,
  ControlWrapper,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  shadcnProps,
  onChange,
  handleFocus,
  handleBlur,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const colorInput = reactive(useColorInput(control, appliedOptions, onChange, clearValue));
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
