<template>
  <component :is="inTable ? CellContent : ControlWrapper" v-bind="wrapperProps">
    <component
      :is="editor"
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? maskFormat?.placeholder"
      :label="appliedOptions.hideLabel ? undefined : computedLabel"
      :aria-label="appliedOptions.hideLabel ? control.label : undefined"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      :model-value="value"
      :counter="control.schema.maxLength"
      v-bind="mergeProps(fieldFeedback, textInput, editorProps)"
      :clearable="false"
      @update:model-value="commitText($event ?? '')"
      @focus="handleFocus"
      @blur="blur"
    >
      <template v-if="startAdornments.length" #prepend-inner>
        <InputAdornmentGroup :entries="startAdornments" edge="start" />
        <VIcon v-if="editorProps.prependInnerIcon" :icon="editorProps.prependInnerIcon" />
      </template>
      <template v-if="endAdornments.length" #append-inner>
        <VIcon v-if="editorProps.appendInnerIcon" :icon="editorProps.appendInnerIcon" />
        <InputAdornmentGroup :entries="endAdornments" edge="end" />
      </template>
      <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
      <template v-if="$slots.append" #append><slot name="append" /></template>
      <template v-if="showClear" #clear="{ props: actions }">
        <TextClearButton
          :icon="editorProps.clearIcon"
          @focus="actions.onFocus"
          @blur="actions.onBlur"
          @clear="clearText"
        />
      </template>
    </component>
    <p v-if="maskFormat?.invalid" role="alert">
      {{ t('mask.invalidToken', 'Invalid mask token pattern.') }}
    </p>
  </component>
</template>

<script setup lang="ts">
import { InputAdornmentGroup } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  applyControlValueOptions,
  createMaskFormat,
  normalizeInputAdornments,
  stringEnumSuggestions,
  useDeferredChange,
  useTextInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { computed, mergeProps } from 'vue';
import { VCombobox, VIcon, VTextarea, VTextField } from 'vuetify/components';
import CellContent from '../cells/CellContent.vue';
import TextClearButton from '../components/TextClearButton.vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  computedLabel,
  clearable,
  handleFocus,
  handleBlur,
  persistentHint,
  vuetifyProps,
} = useVuetifyControl(binding);
const inTable = computed(
  () => props.uischema.label === false && props.uischema.options?.table === true,
);
const wrapperProps = computed(() =>
  inTable.value
    ? { errors: control.value.errors }
    : {
        ...controlWrapper.value,
        styles,
        isFocused: isFocused.value,
        appliedOptions: appliedOptions.value,
      },
);
const fieldFeedback = computed(() =>
  inTable.value
    ? { error: !!control.value.errors, hideDetails: true, density: 'compact' as const }
    : appliedOptions.value.hideControlFeedback
      ? { error: !!control.value.errors, hideDetails: true }
      : { error: false, errorMessages: control.value.errors },
);
const { change, flush, pendingValue } = useDeferredChange(
  binding.control,
  binding.handleChange,
  300,
);

const suggestions = computed(() => {
  const values: unknown = appliedOptions.value.suggestion;
  return Array.isArray(values) && values.every((value) => typeof value === 'string')
    ? values
    : stringEnumSuggestions(control.value.schema);
});
const editor = computed(() => {
  if (maskFormat.value) return VTextField;
  if (appliedOptions.value.multi) return VTextarea;
  return suggestions.value === undefined ? VTextField : VCombobox;
});
const editorProps = computed(() => {
  if (editor.value === VTextarea) return vuetifyProps('v-textarea');
  if (editor.value === VCombobox) {
    return { items: suggestions.value, hideNoData: true, ...vuetifyProps('v-combobox') };
  }
  return vuetifyProps('v-text-field');
});
function update(value: string, displayedValue: string) {
  const { data, path, schema } = control.value;
  const next = applyControlValueOptions(value, schema, appliedOptions.value, data);
  change?.(path, next || clearValue, displayedValue);
}
function blur() {
  flush();
  handleBlur();
}
const t = useTranslator();
const maskFormat = computed(() => createMaskFormat(appliedOptions.value));
const startAdornments = computed(() =>
  normalizeInputAdornments(appliedOptions.value.startAdornment),
);
const endAdornments = computed(() => normalizeInputAdornments(appliedOptions.value.endAdornment));
const {
  value,
  events: textInput,
  commitText,
  clearText,
} = useTextInput(control, appliedOptions, flush, update, maskFormat, pendingValue);
const showClear = computed(
  () => clearable.value && control.value.enabled && !control.value.readonly && !!value.value,
);
</script>
