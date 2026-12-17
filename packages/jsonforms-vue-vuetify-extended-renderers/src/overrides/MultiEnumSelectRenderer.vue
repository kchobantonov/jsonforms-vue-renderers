<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <ClearableField
      :editor="searchable ? VAutocomplete : VSelect"
      :id="control.id + '-input'"
      :class="styles.control.input"
      :label="computedLabel"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      :error-messages="control.errors"
      :error="invalid"
      :aria-label="selectProps.label ?? control.label"
      :aria-labelledby="null"
      :aria-required="control.required || undefined"
      :aria-invalid="invalid"
      :aria-describedby="describedBy"
      :model-value="model.selected.value"
      :items="items"
      item-title="label"
      item-value="value"
      multiple
      chips
      v-bind="selectProps"
      :disabled="isReadonlyInputDisabled(control)"
      :readonly="control.readonly"
      :clearable="clearable"
      :can-clear="model.canClear.value"
      :clear-action="model.clear"
      @update:model-value="model.update"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #chip="{ props: chipProps, index }">
        <VChip v-bind="chipProps" :closable="model.canRemoveItem(model.selected.value[index])" />
      </template>
      <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
      <template v-if="$slots.append" #append><slot name="append" /></template>
    </ClearableField>
    <ArrayChoiceFeedback :id="feedbackId" :entries="entries" />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  isReadonlyInputDisabled,
  useArrayChoiceFeedback,
  useMultiSelectChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import { VAutocomplete, VChip, VSelect } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import { useVuetifyChoiceSearch } from '../util/choiceSearch';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  styles,
  computedLabel,
  persistentHint,
  clearable,
  controlWrapper,
  isFocused,
  vuetifyProps,
  handleFocus,
  handleBlur,
  onChange,
} = useVuetifyControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control);
const model = useMultiSelectChoices(control, appliedOptions, onChange, () => props.schema);
const items = computed(() =>
  model.options.value.map(({ value, label, disabled }) => ({
    value,
    label,
    props: { disabled, 'aria-disabled': disabled || undefined },
  })),
);
const searchable = computed(() => appliedOptions.value.autocomplete === true);
const search = useVuetifyChoiceSearch();
const selectProps = computed(() =>
  searchable.value
    ? { ...search.value, ...vuetifyProps('v-autocomplete') }
    : vuetifyProps('v-select'),
);
</script>
