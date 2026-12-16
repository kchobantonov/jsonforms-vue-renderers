<template>
  <div ref="field" class="jsonforms-primitive-presence" v-bind="activationListeners">
    <slot
      :checked="checked"
      :indeterminate="indeterminate"
      :disabled="disabled"
      :readonly="readonly"
      :describe="describe"
      :change="change"
      :can-clear="canClear"
      :clear="clear"
    />
    <span
      v-if="message"
      :id="descriptionId"
      class="jsonforms-primitive-state"
      :class="{
        'jsonforms-primitive-state-hidden': hideUnsetLabel && kind === 'boolean' && value == null,
      }"
      >{{ message }}</span
    >
    <ChoiceClearButton
      v-if="canClear && !clearInControl"
      data-jsonforms-primitive-clear
      class="jsonforms-primitive-clear"
      @clear="clear"
    />
  </div>
</template>

<script setup lang="ts">
import { resolveData } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, ref, useId } from 'vue';
import ChoiceClearButton from './ChoiceClearButton.vue';
import {
  readonlyActivationListeners,
  useRetainedMixedTreeValue,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = withDefaults(
  defineProps<{
    value?: unknown;
    path: string;
    inputId?: string;
    kind?: 'boolean' | 'null';
    disabled?: boolean;
    readonly?: boolean;
    blockArrowKeys?: boolean;
    clearable?: boolean;
    clearValue?: boolean | null;
    clearInControl?: boolean;
    hideUnsetLabel?: boolean;
  }>(),
  { kind: 'boolean', clearable: true, clearValue: undefined },
);
const emit = defineEmits<{ change: [boolean | null | undefined] }>();
const form = useJsonForms(true);
const translate = useTranslator();
const retainValue = useRetainedMixedTreeValue(() => props.path);
const field = ref<HTMLElement>();
const fallbackId = useId();
const descriptionId = computed(() => (props.inputId ? `${props.inputId}-presence` : fallbackId));
const checked = computed(() =>
  props.kind === 'null' ? props.value === null : props.value === true,
);
const indeterminate = computed(() =>
  props.kind === 'null' ? props.value != null : typeof props.value !== 'boolean',
);
const message = computed(() => {
  const t = translate.value;
  if (props.kind === 'null') {
    if (props.value === null) return t('null.set', 'Set to null');
    if (props.value === undefined) return t('null.notSet', 'Not set');
    return t('null.invalid', 'Invalid value');
  }
  if (typeof props.value === 'boolean') return undefined;
  return props.value == null
    ? t('boolean.notSet', 'Not set')
    : t('boolean.invalid', 'Invalid boolean value');
});
const arrayPosition = computed(() => {
  const path = props.path.split('.');
  return (
    /^\d+$/.test(path.pop() ?? '') && Array.isArray(resolveData(form?.core?.data, path.join('.')))
  );
});
const clearedValue = computed(() => {
  if (!arrayPosition.value && !retainValue()) return props.clearValue;
  return props.kind === 'null' ? null : false;
});
const blocked = computed(() => props.disabled || props.readonly);
const activationListeners = computed(() =>
  readonlyActivationListeners(
    props.readonly,
    props.blockArrowKeys ? ['ArrowLeft', 'ArrowRight'] : undefined,
  ),
);
const canClear = computed(
  () =>
    !blocked.value &&
    props.clearable &&
    props.value !== undefined &&
    (props.kind === 'boolean' || clearedValue.value !== props.value),
);

function describe(authored?: unknown) {
  const ids = typeof authored === 'string' ? authored.trim().split(/\s+/).filter(Boolean) : [];
  if (message.value) ids.push(descriptionId.value);
  return [...new Set(ids)].join(' ') || undefined;
}

function change(next: unknown) {
  if (blocked.value || typeof next !== 'boolean') return;
  if (props.kind === 'boolean') emit('change', next);
  else if (next) emit('change', null);
  else if (canClear.value) emit('change', clearedValue.value);
}

function clear() {
  if (!canClear.value) return;
  field.value
    ?.querySelector<HTMLElement>('[role="switch"], [role="checkbox"], input[type="checkbox"]')
    ?.focus();
  emit('change', clearedValue.value);
}
</script>

<style scoped>
.jsonforms-primitive-presence {
  --primitive-clear-opacity: 0;
  --primitive-clear-events: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  min-inline-size: 0;
  gap: 0.35rem;
}
.jsonforms-primitive-state {
  font-size: 0.875rem;
  opacity: 0.85;
  overflow-wrap: anywhere;
}
.jsonforms-primitive-state-hidden {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.jsonforms-primitive-clear {
  display: inline-grid;
  place-items: center;
  flex: none;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  border: 0;
  border-radius: var(--ant-border-radius, 4px);
  background: transparent;
  color: inherit;
  font: inherit;
}
.jsonforms-primitive-presence :deep([data-jsonforms-primitive-clear]) {
  opacity: var(--primitive-clear-opacity);
  pointer-events: var(--primitive-clear-events);
}
.jsonforms-primitive-presence:is(:hover, :focus-within) {
  --primitive-clear-opacity: 1;
  --primitive-clear-events: auto;
}
@media (hover: none) {
  .jsonforms-primitive-presence {
    --primitive-clear-opacity: 1;
    --primitive-clear-events: auto;
  }
}
</style>
