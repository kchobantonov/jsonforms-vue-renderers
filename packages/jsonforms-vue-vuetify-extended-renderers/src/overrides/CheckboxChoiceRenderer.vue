<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <VLabel v-if="appliedOptions.hideLabel !== true" :for="control.id + '-input'">
      {{ computedLabel }}
    </VLabel>
    <ClearableField
      :editor="VInput"
      group
      clearable
      :can-clear="canClear"
      :clear-action="clear"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :error-messages="control.errors"
    >
      <template #default="{ messagesId }">
        <div
          v-bind="groupAttrs"
          :aria-describedby="feedbackDescription(messagesId.value)"
          :aria-invalid="invalid"
        >
          <VCheckbox
            v-for="(option, index) in options"
            :id="index === 0 ? control.id + '-input' : undefined"
            :key="index"
            :label="option.label"
            :model-value="option.checked"
            :disabled="option.disabled"
            :aria-label="option.label"
            density="compact"
            hide-details
            v-bind="vuetifyProps('v-checkbox[' + String(option.value) + ']')"
            @update:model-value="toggle(option.value, $event === true)"
            @focus="handleFocus"
            @blur="handleBlur"
          />
        </div>
      </template>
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
import { ControlWrapper, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { VCheckbox, VInput, VLabel } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';

import { arrayChoiceButtons } from './arrayChoiceButtons';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  controlWrapper,
  vuetifyProps,
  handleFocus,
  handleBlur,
  persistentHint,
  computedLabel,
  isFocused,
  onChange,
  styles,
} = useVuetifyControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
const { groupAttrs, options, toggle, canRemoveAt, removeImported, canClear, clear } =
  useCheckboxChoices(control, appliedOptions, onChange);
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control, true);
function feedbackDescription(messagesId?: string) {
  return [messagesId, describedBy.value].filter(Boolean).join(' ') || undefined;
}
</script>

<style scoped>
.v-checkbox {
  flex: none;
}
</style>
