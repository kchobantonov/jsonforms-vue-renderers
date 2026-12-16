<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField checkbox :show="choice.canClear.value" @clear="choice.clear">
      <div v-bind="choice.groupAttrs.value" :aria-describedby="describedBy" :aria-invalid="invalid">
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
      :id="feedbackId"
      :entries="entries"
      :removable="choice.canRemoveAt"
      @remove="choice.removeImported"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useArrayChoiceFeedback,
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
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control, true);
</script>
