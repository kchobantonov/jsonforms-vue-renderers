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
      :can-clear="choice.canClear.value"
      :clear-action="choice.clear"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :error-messages="control.errors"
    >
      <template #default="{ messagesId }">
        <div
          v-bind="choice.groupAttrs.value"
          :aria-describedby="feedbackDescription(messagesId.value)"
          :aria-invalid="feedback.invalid.value"
        >
          <VCheckbox
            v-for="(option, index) in options"
            :id="index === 0 ? control.id + '-input' : undefined"
            :key="index"
            :label="option.label"
            :model-value="option.checked"
            :aria-label="option.label"
            density="compact"
            hide-details
            v-bind="option.props"
            :disabled="option.disabled || option.props.disabled === true"
            :aria-readonly="choice.inspectReadonly.value || undefined"
            :readonly="choice.inspectReadonly.value || option.props.readonly === true"
            @update:model-value="choice.toggle(option.value, $event === true)"
            @focus="handleFocus"
            @blur="handleBlur"
          />
        </div>
      </template>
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
import { useVuetifyControl } from '../util/controlFeedback';
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useCheckboxChoiceFeedback,
  useCheckboxChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper } from '@jsonforms/vue-vuetify';
import { VCheckbox, VInput, VLabel } from 'vuetify/components';
import { computed } from 'vue';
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
const choice = useCheckboxChoices(control, appliedOptions, onChange, () => props.schema);
const options = computed(() =>
  choice.options.value.map((option) => ({
    ...option,
    props: vuetifyProps('v-checkbox[' + String(option.value) + ']'),
  })),
);
const feedback = useCheckboxChoiceFeedback(control);
function feedbackDescription(messagesId?: string) {
  return [messagesId, feedback.describedBy.value].filter(Boolean).join(' ') || undefined;
}
</script>

<style scoped>
.v-checkbox {
  flex: none;
}
</style>
