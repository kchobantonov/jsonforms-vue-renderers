<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField checkbox :show="canClear" @clear="clear">
      <div v-bind="groupAttrs" :aria-describedby="describedBy" :aria-invalid="invalid">
        <label
          v-for="(option, index) in options"
          :key="index"
          class="jsonforms-shadcn-checkbox-row"
        >
          <Checkbox
            :id="index === 0 ? inputId(control) : undefined"
            class="jsonforms-shadcn-checkbox"
            :model-value="option.checked"
            :disabled="option.disabled"
            :aria-label="option.label"
            v-bind="shadcnProps('CheckboxRoot')"
            @update:model-value="toggle(option.value, $event === true)"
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
      :removable="canRemoveAt"
      @remove="removeImported"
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
const { groupAttrs, options, toggle, canRemoveAt, removeImported, canClear, clear } =
  useCheckboxChoices(control, appliedOptions, onChange);
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control, true);
</script>
