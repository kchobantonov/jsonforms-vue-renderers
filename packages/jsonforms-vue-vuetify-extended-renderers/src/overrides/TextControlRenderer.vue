<template>
  <component :is="inTable ? CellContent : ControlWrapper" v-bind="wrapperProps">
    <component
      :is="editor"
      ref="nativeEditor"
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :autofocus="appliedOptions.focus && !editorReplaced"
      :placeholder="appliedOptions.placeholder ?? maskFormat?.placeholder"
      :label="inTable || appliedOptions.hideLabel ? undefined : computedLabel"
      :aria-labelledby="null"
      :aria-label="accessibleLabel"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      :model-value="value"
      :counter="control.schema.maxLength"
      v-bind="mergeProps(fieldFeedback, textInput, editorProps, tableFeedback, editorEvents)"
      :disabled="!editTarget.enabled"
      :readonly="editTarget.readonly"
      :clearable="false"
      @focus="handleFocus"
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
          :compact="compactClearButton"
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
import { useVuetifyControl } from '../util/controlFeedback';
import { InputAdornmentGroup } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  applyControlValueOptions,
  useMaskFormat,
  useInputAdornments,
  stringEnumSuggestions,
  useDeferredChange,
  useCellFeedbackDescription,
  useTableCellLabel,
  useTextInput,
  withNativeTextPermissions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import {
  computed,
  mergeProps,
  nextTick,
  shallowRef,
  watch,
  type ComponentPublicInstance,
} from 'vue';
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
const tableCellLabel = useTableCellLabel();
const { errorId, feedbackProps } = useCellFeedbackDescription(control);
const wrapperProps = computed(() =>
  inTable.value
    ? { errors: control.value.errors, errorId }
    : {
        ...controlWrapper.value,
        styles,
        isFocused: isFocused.value,
        appliedOptions: appliedOptions.value,
      },
);
const fieldFeedback = computed(() =>
  inTable.value
    ? {
        error: !!control.value.errors,
        hideDetails: true,
        density: 'compact' as const,
        variant: 'plain' as const,
      }
    : appliedOptions.value.hideControlFeedback
      ? { error: !!control.value.errors, hideDetails: true }
      : { error: false, errorMessages: control.value.errors },
);
const maskFormat = useMaskFormat(appliedOptions, control);
const suggestions = computed(() => {
  const values: unknown = appliedOptions.value.suggestion;
  return Array.isArray(values) && values.every((value) => typeof value === 'string')
    ? values
    : stringEnumSuggestions(control.value.schema, control.value.rootSchema);
});
const editor = computed(() => {
  if (maskFormat.value) return VTextField;
  if (appliedOptions.value.multi) return VTextarea;
  return suggestions.value === undefined ? VTextField : VCombobox;
});
const compactClearButton = computed(() => inTable.value || editor.value === VTextField);
const nativeEditor = shallowRef<ComponentPublicInstance>();
const editorReplaced = shallowRef(false);
const editorProps = computed(() => {
  if (editor.value === VTextarea) return vuetifyProps('v-textarea');
  if (editor.value === VCombobox) {
    return { items: suggestions.value, hideNoData: true, ...vuetifyProps('v-combobox') };
  }
  return vuetifyProps('v-text-field');
});
const accessibleLabel = computed(
  () =>
    editorProps.value.label ??
    (inTable.value ? tableCellLabel() : undefined) ??
    control.value.label,
);
const tableFeedback = computed(() => (inTable.value ? feedbackProps(editorProps.value) : {}));
const editTarget = computed(() => withNativeTextPermissions(control.value, editorProps.value));
const { change, flush, cancel, pendingValue } = useDeferredChange(
  editTarget,
  binding.handleChange,
  300,
);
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
const { startAdornments, endAdornments } = useInputAdornments(() => appliedOptions.value);
const {
  value,
  events: textInput,
  commitText,
  clearText,
  discardComposition,
} = useTextInput(editTarget, appliedOptions, flush, update, maskFormat, pendingValue);

const editorEvents = computed(() => {
  const current = editor.value;
  return {
    'onUpdate:modelValue': (text?: string | null) => {
      if (current === editor.value) commitText(text ?? '');
    },
    onBlur: () => {
      if (current === editor.value) blur();
    },
  };
});

watch(editor, (current, _previous, onCleanup) => {
  editorReplaced.value = true;
  cancel();
  discardComposition();
  isFocused.value = false;
  const element: unknown = nativeEditor.value?.$el;
  if (!(element instanceof HTMLElement)) return;
  const root = element.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot)) return;
  if (!element.contains(root.activeElement)) return;
  const document = element.ownerDocument;
  const previousFocus = document.activeElement;
  let stale = false;
  onCleanup(() => (stale = true));
  void nextTick(() => {
    if (stale || current !== editor.value || !editTarget.value.enabled) return;
    if (root.activeElement && root.activeElement !== document.body) return;
    if (document.activeElement !== previousFocus && document.activeElement !== document.body)
      return;
    const replacement: HTMLElement | undefined = nativeEditor.value?.$el;
    replacement?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea')?.focus({
      preventScroll: true,
    });
  });
});
const showClear = computed(
  () => clearable.value && editTarget.value.enabled && !editTarget.value.readonly && !!value.value,
);
</script>
