<template>
  <span
    v-if="inspecting"
    :id="id"
    ref="inspection"
    role="group"
    :aria-label="label || chooseLabel"
    :aria-invalid="invalid"
    :aria-description="description"
    tabindex="0"
    class="jsonforms-color-inspection"
    @focus="$emit('focus')"
    @blur="$emit('blur')"
  >
    <span class="jsonforms-color-swatch" :style="{ '--color-swatch': swatch }" aria-hidden="true" />
    {{ readonlyValue || t('color.empty', 'No color') }}
  </span>
  <button
    v-else
    ref="trigger"
    :id="id"
    type="button"
    class="jsonforms-color-trigger"
    :class="{ 'jsonforms-color-trigger--with-value': displayValue }"
    :aria-label="triggerLabel"
    :aria-description="description"
    :aria-invalid="invalid"
    :disabled="disabled"
    aria-haspopup="dialog"
    @click="open"
  >
    <span class="jsonforms-color-swatch" :style="{ '--color-swatch': swatch }" aria-hidden="true" />
    <span v-if="displayValue">{{ displayValue }}</span>
  </button>
  <dialog ref="dialog" class="jsonforms-color-dialog" :aria-label="chooseLabel" @close="end">
    <label>
      {{ t('color.channels', 'Color channels') }}
      <select
        class="jsonforms-color-dialog-control"
        :value="view"
        @change="setView(($event.target as HTMLSelectElement).value as ColorSaveFormat)"
      >
        <option value="hex">Hex</option>
        <option value="hex3">Hex3</option>
        <option value="rgb">RGB</option>
        <option value="hsb">HSB</option>
      </select>
    </label>
    <input
      type="color"
      :value="nativeValue"
      :aria-label="chooseLabel"
      @change="chooseNativeHex(($event.target as HTMLInputElement).value)"
    />
    <input
      type="text"
      class="jsonforms-color-dialog-control"
      :value="channelText"
      :aria-label="t('color.channelValue', 'Channel value')"
      :aria-invalid="!!channelError"
      spellcheck="false"
      v-bind="channelEvents"
      @input="stage(($event.target as HTMLInputElement).value)"
      @blur="flush"
      @keydown.enter="confirm"
    />
    <label>
      {{ t('color.opacity', 'Opacity') }}
      <input
        type="range"
        min="0"
        max="100"
        :disabled="!color"
        :value="opacity"
        @change="chooseOpacity(Number(($event.target as HTMLInputElement).value))"
      />
      <output>{{ opacity }}%</output>
    </label>
    <p v-if="channelError" role="alert">
      {{ channelError }}
    </p>
    <footer>
      <button v-if="clearable" type="button" class="jsonforms-color-dialog-control" @click="clear">
        {{ t('color.clear', 'Clear color') }}
      </button>
      <button type="button" class="jsonforms-color-dialog-control" @click="dialog?.close()">
        {{ t('composite.close', 'Close') }}
      </button>
    </footer>
  </dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { type ColorSaveFormat } from '../core/color';
import {
  useColorPicker,
  type ColorPickerEvents,
  type ColorPickerProps,
} from '../util/useColorPicker';

const props = defineProps<ColorPickerProps>();
const emit = defineEmits<ColorPickerEvents>();
const trigger = ref<HTMLButtonElement>();
const inspection = ref<HTMLElement>();
const dialog = ref<HTMLDialogElement>();
const {
  t,
  inspecting,
  chooseLabel,
  triggerLabel,
  invalid,
  description,
  channelError,
  view,
  swatch,
  nativeValue,
  opacity,
  chooseNativeHex,
  chooseOpacity,
  restoreFocus,
  text: channelText,
  setView,
  discardDraft,
  channelEvents,
  stage,
  flush,
  confirm,
} = useColorPicker(
  props,
  (color) => emit('change', color),
  { trigger: () => trigger.value, inspection: () => inspection.value },
  () => dialog.value?.close(),
);

function open() {
  if (props.disabled) return;
  setView(props.format);
  dialog.value?.showModal();
  emit('focus');
}

function end() {
  discardDraft();
  restoreFocus();
  emit('blur');
}

function clear() {
  emit('clear');
  discardDraft();
}
</script>

<style scoped>
.jsonforms-color-inspection,
.jsonforms-color-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.jsonforms-color-trigger {
  justify-content: center;
  flex: none;
  width: 2rem;
  height: 2rem;
  color: inherit;
  cursor: pointer;
}
.jsonforms-color-trigger:disabled {
  cursor: default;
}
.jsonforms-color-trigger--with-value {
  width: auto;
  min-width: 2rem;
}
.jsonforms-color-swatch {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  border: 1px solid currentColor;
  border-radius: 0.25rem;
  background:
    linear-gradient(var(--color-swatch, transparent), var(--color-swatch, transparent)),
    repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 50% / 0.5rem 0.5rem;
}
.jsonforms-color-dialog {
  color-scheme: light dark;
  background: Canvas;
  color: CanvasText;
  border: 1px solid GrayText;
  border-radius: var(--ant-border-radius, 0.5rem);
  max-width: calc(100vw - 2rem);
  width: 20rem;
  padding: 1rem;
  margin: auto;
}
.jsonforms-color-dialog[open] {
  display: grid;
  gap: 0.75rem;
}
.jsonforms-color-dialog label,
.jsonforms-color-dialog footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.jsonforms-color-dialog footer {
  justify-content: flex-end;
}
.jsonforms-color-dialog-control {
  border: 1px solid GrayText;
  border-radius: 0.25rem;
  padding: 0.25rem 0.5rem;
}
</style>

<style>
.jsonforms-color-field {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  width: 100%;
}
.jsonforms-color-field > .jsonforms-color-text {
  flex: 1;
  min-width: 0;
}
</style>
