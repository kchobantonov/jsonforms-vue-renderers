<template>
  <div class="jsonforms-slider-field">
    <div v-if="!hideValues" class="jsonforms-slider-values">
      <span data-slider-min>{{ minimum }}</span>
      <span data-slider-value>{{ valueText }}</span>
      <span data-slider-max>{{ maximum }}</span>
    </div>
    <div
      ref="track"
      @keydown.capture="blockReadonlyKey"
      @pointerdown.capture="blockReadonlyPointer"
      @mousedown.capture="blockReadonlyPointer"
      @touchstart.capture="blockReadonlyPointer"
      @click.capture="blockReadonlyPointer"
    >
      <slot />
    </div>
    <div v-if="diagnostic" :id="`${id}-diagnostic`" role="status">{{ diagnostic }}</div>
    <slot name="clear" :clear="clearAndFocus" />
  </div>
</template>

<script setup lang="ts">
import { isSliderKey } from '@chobantonov/jsonforms-vue-renderer-common';
import { onMounted, onUpdated, useTemplateRef } from 'vue';

const props = defineProps<{
  id: string;
  label?: string;
  minimum?: number;
  maximum?: number;
  position?: number;
  valueText: string;
  diagnostic?: string;
  invalid?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  hideValues?: boolean;
}>();
const emit = defineEmits<{ clear: [] }>();
const track = useTemplateRef<HTMLDivElement>('track');

function sliderThumb() {
  return track.value?.querySelector<HTMLElement>('[role="slider"]');
}

function syncThumb() {
  // Library sliders generally forward attributes to the track wrapper. The
  // focusable thumb needs the form label and schema values, including when
  // the widget is moving on an internal index track.
  const thumb = sliderThumb();
  if (!thumb) return;
  const attrs = {
    id: props.id,
    'aria-label': props.label,
    'aria-valuemin': props.minimum,
    'aria-valuemax': props.maximum,
    'aria-valuenow': props.position,
    'aria-valuetext': props.valueText,
    'aria-invalid': props.invalid || undefined,
    'aria-disabled': props.disabled || undefined,
    'aria-readonly': props.readonly || undefined,
  };
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined) thumb.removeAttribute(name);
    else thumb.setAttribute(name, String(value));
  }
  const diagnosticId = `${props.id}-diagnostic`;
  const descriptions = new Set(thumb.getAttribute('aria-describedby')?.match(/\S+/g));
  if (props.diagnostic) descriptions.add(diagnosticId);
  else descriptions.delete(diagnosticId);
  if (descriptions.size) thumb.setAttribute('aria-describedby', [...descriptions].join(' '));
  else thumb.removeAttribute('aria-describedby');
}

function clearAndFocus() {
  sliderThumb()?.focus();
  emit('clear');
}

function blockReadonlyKey(event: KeyboardEvent) {
  if (!props.readonly || !isSliderKey(event, true)) return;
  event.preventDefault();
  event.stopPropagation();
}

function blockReadonlyPointer(event: Event) {
  if (!props.readonly) return;
  event.preventDefault();
  event.stopPropagation();
  sliderThumb()?.focus();
}

onMounted(syncThumb);
onUpdated(syncThumb);
</script>

<style scoped>
.jsonforms-slider-values {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
  gap: 0.5rem;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.jsonforms-slider-values > :nth-child(2) {
  text-align: center;
}

.jsonforms-slider-values > :last-child {
  text-align: end;
}
</style>
