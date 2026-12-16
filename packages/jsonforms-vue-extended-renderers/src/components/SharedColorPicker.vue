<template>
  <span
    v-if="inspecting"
    :id="id"
    ref="inspection"
    role="group"
    :aria-label="label || chooseLabel"
    :aria-invalid="!!error"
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
    :aria-label="triggerLabel"
    :disabled="disabled"
    aria-haspopup="dialog"
    @click="open"
  >
    <span class="jsonforms-color-swatch" :style="{ '--color-swatch': swatch }" />
  </button>
  <dialog ref="dialog" class="jsonforms-color-dialog" :aria-label="chooseLabel" @close="end">
    <label>
      {{ t('color.channels', 'Color channels') }}
      <select
        class="jsonforms-color-dialog-control"
        v-model="view"
        @change="channelDraft = undefined"
      >
        <option value="hex">Hex</option>
        <option value="hex3">Hex3</option>
        <option value="rgb">RGB</option>
        <option value="hsb">HSB</option>
      </select>
    </label>
    <input type="color" :value="nativeValue" :aria-label="chooseLabel" @change="chooseNative" />
    <input
      type="text"
      class="jsonforms-color-dialog-control"
      :value="channelText"
      :aria-label="t('color.channelValue', 'Channel value')"
      :aria-invalid="channelDraft !== undefined || undefined"
      spellcheck="false"
      @change="chooseChannels"
      @keydown.enter.prevent="chooseChannels"
    />
    <label>
      {{ t('color.opacity', 'Opacity') }}
      <input
        type="range"
        min="0"
        max="100"
        :disabled="!color"
        :value="opacity"
        @change="chooseOpacity"
      />
      <output>{{ opacity }}%</output>
    </label>
    <p v-if="error || channelDraft !== undefined" role="alert">
      {{ error || t('color.invalid', 'Enter a supported color.') }}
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
import { useTranslator } from '@jsonforms/vue';
import { computed, nextTick, ref, watch } from 'vue';
import { parseColor, serializeColor, type ColorSaveFormat, type RgbaColor } from '../core/color';

const props = defineProps<{
  id?: string;
  label?: string;
  color?: RgbaColor;
  format: ColorSaveFormat;
  disabled: boolean;
  readonlyValue?: string;
  clearable: boolean;
  error?: string;
}>();
const emit = defineEmits<{ change: [color: RgbaColor]; clear: []; focus: []; blur: [] }>();
const t = useTranslator();
const trigger = ref<HTMLButtonElement>();
const inspection = ref<HTMLElement>();
const inspecting = computed(() => props.readonlyValue !== undefined);
const dialog = ref<HTMLDialogElement>();
const view = ref<ColorSaveFormat>();
const channelDraft = ref<string>();
const chooseLabel = computed(() => t.value('editor.chooseColor', 'Choose a color'));
const triggerLabel = computed(() =>
  props.label
    ? t
        .value('color.chooseFor', 'Choose color for {label}', { label: props.label })
        .replace('{label}', props.label)
    : chooseLabel.value,
);
const swatch = computed(() => props.color && serializeColor(props.color, 'hex'));
const nativeValue = computed(() =>
  props.color ? serializeColor({ ...props.color, a: 1 }, 'hex') : '#ffffff',
);
const opacity = computed(() => Math.round((props.color?.a ?? 1) * 100));
const channelText = computed(
  () =>
    channelDraft.value ??
    (props.color ? (serializeColor(props.color, view.value ?? props.format) ?? swatch.value) : ''),
);

function open() {
  if (props.disabled) return;
  channelDraft.value = undefined;
  view.value = props.format;
  dialog.value?.showModal();
  emit('focus');
}

function end() {
  channelDraft.value = undefined;
  (inspection.value ?? trigger.value)?.focus();
  emit('blur');
}

function chooseNative(event: Event) {
  const next = parseColor((event.target as HTMLInputElement).value);
  if (next) emit('change', { ...next, a: props.color?.a ?? 1 });
  channelDraft.value = undefined;
}

function chooseOpacity(event: Event) {
  if (props.color)
    emit('change', { ...props.color, a: Number((event.target as HTMLInputElement).value) / 100 });
}

function chooseChannels(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  const color = parseColor(value);
  channelDraft.value = color ? undefined : value;
  if (color) emit('change', color);
}

function clear() {
  emit('clear');
  channelDraft.value = undefined;
}

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) dialog.value?.close();
  },
);

watch(inspecting, async (readonly) => {
  const previous = readonly ? trigger.value : inspection.value;
  if (!previous?.matches(':focus')) return;
  await nextTick();
  (readonly ? inspection.value : trigger.value)?.focus();
});
</script>

<style scoped>
.jsonforms-color-inspection {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.jsonforms-color-trigger {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 2rem;
  height: 2rem;
  color: inherit;
  cursor: pointer;
}
.jsonforms-color-trigger:disabled {
  cursor: default;
}
.jsonforms-color-swatch {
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
