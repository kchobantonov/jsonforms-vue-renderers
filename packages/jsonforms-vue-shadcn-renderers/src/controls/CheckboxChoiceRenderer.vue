<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField checkbox :show="choice.canClear.value" @clear="choice.clear">
      <div
        v-bind="choice.groupAttrs.value"
        :aria-describedby="feedback.describedBy.value"
        :aria-invalid="feedback.invalid.value"
      >
        <label
          v-for="(option, index) in choice.options.value"
          :key="index"
          class="jsonforms-shadcn-checkbox-row"
        >
          <Checkbox
            :id="index === 0 ? inputId(control) : undefined"
            class="jsonforms-shadcn-checkbox"
            :model-value="option.checked"
            :aria-label="option.label"
            v-bind="shadcnProps('CheckboxRoot')"
            :disabled="option.disabled || shadcnProps('CheckboxRoot').disabled === true"
            :aria-readonly="choice.inspectReadonly.value || undefined"
            @update:model-value="choice.toggle(option.value, $event === true)"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          {{ option.label }}
        </label>
      </div>
    </ClearableField>
    <ArrayChoiceFeedback
      :buttons="arrayChoiceButtons"
      :id="feedback.id.value"
      :required-id="feedback.requiredId.value"
      :entries="feedback.entries.value"
      :removable="choice.canRemoveAt"
      @remove="choice.removeImported"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useCheckboxChoiceFeedback,
  useCheckboxChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';
import { useShadcnControl } from '../util';
import ClearableField from './ClearableField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

import { arrayChoiceButtons } from './arrayChoiceButtons';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  controlWrapper,
  shadcnProps,
  handleFocus,
  handleBlur,
  onChange,
  styles,
} = useShadcnControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
const choice = useCheckboxChoices(control, appliedOptions, onChange, () => props.schema);
const feedback = useCheckboxChoiceFeedback(control);
</script>
