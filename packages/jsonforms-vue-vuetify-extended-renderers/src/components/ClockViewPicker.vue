<template>
  <VTimePicker
    v-if="!columns"
    v-bind="$attrs"
    :model-value="modelValue"
    :format="format"
    :disabled="disabled"
    :readonly="readonly"
    @update:model-value="emit('update:modelValue', $event)"
    @update:minute="finish(() => emit('update:minute', $event))"
    @update:second="finish(() => emit('update:second', $event))"
  >
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </VTimePicker>
  <VCard v-else :style="$attrs.style" :class="$attrs.class">
    <VCardTitle v-if="$attrs.title">{{ $attrs.title }}</VCardTitle>
    <div class="d-flex align-center ga-2 pa-3">
      <VTextField
        v-for="field in fields"
        :key="field.column"
        :label="field.label"
        :model-value="field.value"
        type="number"
        :min="field.min"
        :max="field.max"
        step="1"
        density="compact"
        hide-details
        :disabled="disabled"
        :readonly="readonly"
        @change="select(field.column, $event)"
      />
      <VSelect
        v-if="showPeriod"
        :label="translate('time.period', 'Period')"
        :items="['AM', 'PM']"
        :model-value="period"
        density="compact"
        hide-details
        :disabled="disabled"
        :readonly="readonly"
        @update:model-value="setPeriod"
      />
    </div>
    <p v-if="outOfRange" class="px-3 pb-2 text-error" role="status">
      {{ translate('time.outOfRange', 'Select a time within the allowed range.') }}
    </p>
    <VCardActions v-if="$slots.actions" class="justify-end">
      <slot name="actions" />
    </VCardActions>
  </VCard>
</template>

<script setup lang="ts">
import type { ClockView } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { computed, inject, nextTick, reactive, ref, useAttrs, watch } from 'vue';
import {
  VCard,
  VCardActions,
  VCardTitle,
  VSelect,
  VTextField,
  VTimePicker,
} from 'vuetify/components';
import { clockCanFinishKey, clockViewsKey } from '../util/clockViews';

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  views?: ClockView[];
  modelValue?: string | null;
  format?: 'ampm' | '24hr';
  disabled?: boolean;
  readonly?: boolean;
}>();
const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:minute': [value: number];
  'update:second': [value: number];
}>();

const canFinish = inject(clockCanFinishKey, undefined);
const inherited = inject(clockViewsKey, undefined);
const attrs = useAttrs();
const columns = computed(() => props.views ?? inherited?.value);
const t = useTranslator(true);
const translate = (key: string, fallback: string) => t?.value(key, fallback) ?? fallback;
const labels = computed(() => ({
  hours: translate('time.hours', 'Hours'),
  minutes: translate('time.minutes', 'Minutes'),
  seconds: translate('time.seconds', 'Seconds'),
}));
const isAmPm = computed(() => props.format === 'ampm');
const outOfRange = ref(false);
const parts = reactive({ hours: 0, minutes: 0, seconds: 0 });
const displayHour = computed(() => (isAmPm.value ? parts.hours % 12 || 12 : parts.hours));
const showPeriod = computed(() => isAmPm.value && columns.value?.includes('hours'));
const period = computed(() => (parts.hours < 12 ? 'AM' : 'PM'));
const fields = computed(() =>
  columns.value?.map((column) => ({
    column,
    label: labels.value[column],
    ...(column === 'hours'
      ? { value: displayHour.value, min: isAmPm.value ? 1 : 0, max: isAmPm.value ? 12 : 23 }
      : { value: parts[column], min: 0, max: 59 }),
  })),
);
watch(
  () => props.modelValue,
  (value) => {
    const [hours = 0, minutes = 0, seconds = 0] = (value ?? '').split(':').map(Number);
    Object.assign(parts, { hours, minutes, seconds });
    outOfRange.value = false;
  },
  { immediate: true },
);

function allowsPart(rule: unknown, value: number) {
  if (Array.isArray(rule)) return rule.includes(value);
  return typeof rule !== 'function' || Boolean(rule(value));
}

function finish(notify: () => void) {
  if (!canFinish) notify();
  else
    void nextTick(() => {
      if (canFinish.value) notify();
    });
}

function commit(column: ClockView) {
  const value = [parts.hours, parts.minutes, parts.seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  const eligible =
    (typeof attrs.min !== 'string' || value >= attrs.min) &&
    (typeof attrs.max !== 'string' || value <= attrs.max) &&
    allowsPart(attrs['allowed-hours'] ?? attrs.allowedHours, parts.hours) &&
    allowsPart(attrs['allowed-minutes'] ?? attrs.allowedMinutes, parts.minutes) &&
    allowsPart(attrs['allowed-seconds'] ?? attrs.allowedSeconds, parts.seconds);
  outOfRange.value = !eligible;
  if (!eligible) return;
  emit('update:modelValue', value);
  const visible = columns.value ?? [];
  if (column === visible[visible.length - 1]) finish(() => emit('update:second', parts.seconds));
}

function select(column: ClockView, event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.validity.valid || input.value === '') return;
  const value = Number(input.value);
  parts[column] =
    column === 'hours' && isAmPm.value ? (value % 12) + (parts.hours >= 12 ? 12 : 0) : value;
  commit(column);
}

function setPeriod(period: string) {
  parts.hours = (parts.hours % 12) + (period === 'PM' ? 12 : 0);
  commit('hours');
}
</script>
