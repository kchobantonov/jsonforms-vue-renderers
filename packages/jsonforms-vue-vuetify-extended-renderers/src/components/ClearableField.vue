<template>
  <component
    :is="fieldComponent"
    v-bind="fieldAttrs()"
    class="jsonforms-vuetify-clearable-field"
    :model-value="modelValue"
    :prepend-inner-icon="prependInnerIcon"
    :append-inner-icon="appendInnerIcon"
    :disabled="disabled"
    :readonly="readonly"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template v-for="name in forwardedSlots()" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
    <template v-if="startAdornments.length" #prepend-inner="slotProps">
      <InputAdornmentGroup :entries="startAdornments" edge="start" />
      <slot name="prepend-inner" v-bind="forwardedProps(slotProps)">
        <VIcon
          v-if="prependInnerIcon"
          :icon="prependInnerIcon"
          v-bind="{ onClick: $attrs['onClick:prependInner'] }"
        />
      </slot>
    </template>
    <template v-if="textFieldSuffix" #append-inner="slotProps">
      <slot name="append-inner" v-bind="forwardedProps(slotProps)">
        <VIcon
          v-if="appendInnerIcon"
          :icon="appendInnerIcon"
          v-bind="{ onClick: $attrs['onClick:appendInner'] }"
        />
      </slot>
      <InputAdornmentGroup :entries="endAdornments" edge="end" />
    </template>
    <template v-if="composeTrailing" #[clearSlot]="slotProps">
      <slot v-if="editor" :name="clearSlot" v-bind="forwardedProps(slotProps)" />
      <TextClearButton
        v-if="showClear"
        :icon="clearIcon"
        :compact="compactClear"
        :label="clearLabel"
        v-on="clearFocusEvents(slotProps)"
        @clear="clear"
      />
      <InputAdornmentGroup v-if="!textFieldSuffix" :entries="endAdornments" edge="end" />
    </template>
  </component>
</template>

<script setup lang="ts" generic="T">
import { InputAdornmentGroup } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useInputAdornments,
  type InputAdornmentOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, nextTick, useAttrs, useSlots, type Component } from 'vue';
import { VIcon, VTextField } from 'vuetify/components';
import TextClearButton from './TextClearButton.vue';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    editor?: Component;
    modelValue?: T | null;
    clearable?: boolean;
    canClear?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    group?: boolean;
    clearAction?: () => void;
    clearLabel?: string;
    clearIcon?: InstanceType<typeof VTextField>['$props']['clearIcon'];
    prependInnerIcon?: InstanceType<typeof VTextField>['$props']['prependInnerIcon'];
    appendInnerIcon?: InstanceType<typeof VTextField>['$props']['appendInnerIcon'];
    adornments?: InputAdornmentOptions;
  }>(),
  { canClear: undefined },
);
const emit = defineEmits<{ 'update:modelValue': [T | null] }>();
const attrs = useAttrs();
const slots = useSlots();
const fieldComponent = computed(() => props.editor ?? VTextField);
const compactClear = computed(() => !props.editor && !props.group);
const fieldAttrs = () => ({
  ...attrs,
  clearable: props.group ? undefined : false,
  tabindex: props.group ? -1 : undefined,
});
const clearSlot = computed(() => {
  if (props.group) return 'append';
  return props.editor ? 'append-inner' : 'clear';
});
const hasClearableValue = computed(
  () => props.canClear ?? (props.modelValue != null && props.modelValue !== ''),
);
const showClear = computed(
  () => props.clearable && !props.disabled && !props.readonly && hasClearableValue.value,
);
const { startAdornments, endAdornments } = useInputAdornments(() => props.adornments);
const textFieldSuffix = computed(
  () => !props.editor && !props.group && endAdornments.value.length > 0,
);
const composeTrailing = computed(
  () => showClear.value || (!textFieldSuffix.value && endAdornments.value.length > 0),
);
function forwardedSlots() {
  const composed = [
    startAdornments.value.length ? 'prepend-inner' : undefined,
    textFieldSuffix.value ? 'append-inner' : undefined,
    composeTrailing.value ? clearSlot.value : undefined,
  ];
  return Object.keys(slots).filter((name) => !composed.includes(name));
}
function forwardedProps(slotProps: Record<string, unknown> | null | undefined) {
  return slotProps ?? {};
}
function clearFocusEvents(slotProps?: { props?: { onFocus?: () => void; onBlur?: () => void } }) {
  return { focus: slotProps?.props?.onFocus, blur: slotProps?.props?.onBlur };
}

async function restoreGroupFocus(input: HTMLElement | null, field: HTMLElement | null) {
  await nextTick();
  if (input?.isConnected && !input.matches(':disabled')) return;
  const target = field?.querySelector<HTMLElement>(
    'input:is([type="radio"], [type="checkbox"]):not(:disabled)',
  );
  (target ?? field)?.focus();
}

function clear(input: HTMLInputElement | HTMLTextAreaElement | null, field: HTMLElement | null) {
  const group = props.group ? field : null;
  (input ?? group)?.focus();
  if (props.clearAction) props.clearAction();
  else emit('update:modelValue', null);
  if (group) void restoreGroupFocus(input, group);
}
</script>

<style scoped>
.jsonforms-vuetify-clearable-field :deep(.v-field__clearable),
.jsonforms-vuetify-clearable-field :deep([data-jsonforms-text-clear]) {
  opacity: 0;
  pointer-events: none;
}
.jsonforms-vuetify-clearable-field :deep(.v-field:focus-within .v-field__clearable),
.jsonforms-vuetify-clearable-field :deep(.v-field:hover .v-field__clearable),
.jsonforms-vuetify-clearable-field:focus-within :deep([data-jsonforms-text-clear]),
.jsonforms-vuetify-clearable-field:hover :deep([data-jsonforms-text-clear]) {
  opacity: 1;
  pointer-events: auto;
}
</style>
