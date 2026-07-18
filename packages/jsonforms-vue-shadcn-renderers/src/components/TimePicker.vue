<template>
  <div class="jsonforms-shadcn-time-picker" :class="$attrs.class">
    <div
      v-for="part in visibleParts"
      :key="part.key"
      class="jsonforms-shadcn-time-picker-part"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        :disabled="disabled"
        :aria-label="`Increase ${part.label.toLowerCase()}`"
        @click="adjust(part.key, 1)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 15 6-6 6 6" />
        </svg>
      </Button>
      <Input
        type="number"
        inputmode="numeric"
        :min="part.min"
        :max="part.max"
        :value="values[part.key] ?? ''"
        :disabled="disabled"
        :aria-label="part.label"
        @input="setPart(part.key, ($event.target as HTMLInputElement).value)"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        :disabled="disabled"
        :aria-label="`Decrease ${part.label.toLowerCase()}`"
        @click="adjust(part.key, -1)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Button>
      <span>{{ part.label }}</span>
    </div>

    <div v-if="ampm" class="jsonforms-shadcn-time-picker-period" aria-label="AM or PM">
      <Button
        type="button"
        :variant="period === 'AM' ? 'default' : 'outline'"
        size="sm"
        :disabled="disabled"
        @click="setPeriod('AM')"
      >
        AM
      </Button>
      <Button
        type="button"
        :variant="period === 'PM' ? 'default' : 'outline'"
        size="sm"
        :disabled="disabled"
        @click="setPeriod('PM')"
      >
        PM
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { Button } from './ui/button';
import { Input } from './ui/input';

defineOptions({ inheritAttrs: false });

type TimePart = 'hours' | 'minutes' | 'seconds';

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    min?: string;
    max?: string;
    useSeconds?: boolean;
    ampm?: boolean;
    disabled?: boolean;
  }>(),
  {
    useSeconds: false,
    ampm: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const values = reactive<Record<TimePart, number | undefined>>({
  hours: undefined,
  minutes: undefined,
  seconds: undefined,
});
const period = ref<'AM' | 'PM'>('AM');

const visibleParts = computed<
  Array<{ key: TimePart; label: string; min: number; max: number }>
>(() => [
  {
    key: 'hours',
    label: 'Hours',
    min: props.ampm ? 1 : 0,
    max: props.ampm ? 12 : 23,
  },
  { key: 'minutes', label: 'Minutes', min: 0, max: 59 },
  ...(props.useSeconds
    ? [{ key: 'seconds' as const, label: 'Seconds', min: 0, max: 59 }]
    : []),
]);

watch(
  () => [props.modelValue, props.ampm, props.useSeconds] as const,
  ([value]) => {
    const [rawHours, rawMinutes, rawSeconds] = String(value ?? '')
      .split(':')
      .map((part) => Number(part));
    if (!Number.isFinite(rawHours) || !Number.isFinite(rawMinutes)) {
      values.hours = undefined;
      values.minutes = undefined;
      values.seconds = undefined;
      period.value = 'AM';
      return;
    }

    period.value = rawHours >= 12 ? 'PM' : 'AM';
    values.hours = props.ampm
      ? rawHours === 0
        ? 12
        : rawHours > 12
          ? rawHours - 12
          : rawHours
      : rawHours;
    values.minutes = rawMinutes;
    values.seconds = Number.isFinite(rawSeconds) ? rawSeconds : 0;
  },
  { immediate: true },
);

const to24Hour = () => {
  const hours = values.hours;
  if (hours === undefined) return undefined;
  if (!props.ampm) return hours;
  if (period.value === 'PM') return hours === 12 ? 12 : hours + 12;
  return hours === 12 ? 0 : hours;
};

const formatted = () => {
  const hours = to24Hour();
  if (hours === undefined || values.minutes === undefined) return undefined;
  const result = `${String(hours).padStart(2, '0')}:${String(values.minutes).padStart(2, '0')}`;
  return props.useSeconds
    ? `${result}:${String(values.seconds ?? 0).padStart(2, '0')}`
    : result;
};

const isValid = (value: string) => {
  const comparable = props.useSeconds ? value : value.slice(0, 5);
  if (
    props.min &&
    comparable < (props.useSeconds ? props.min : props.min.slice(0, 5))
  )
    return false;
  if (
    props.max &&
    comparable > (props.useSeconds ? props.max : props.max.slice(0, 5))
  )
    return false;
  return true;
};

const commit = () => {
  const value = formatted();
  if (value && isValid(value)) emit('update:modelValue', value);
};

const setPart = (part: TimePart, value: string) => {
  const config = visibleParts.value.find((candidate) => candidate.key === part);
  const parsed = Number.parseInt(value, 10);
  values[part] =
    config && Number.isFinite(parsed)
      ? Math.min(config.max, Math.max(config.min, parsed))
      : undefined;
  commit();
};

const adjust = (part: TimePart, direction: 1 | -1) => {
  const config = visibleParts.value.find((candidate) => candidate.key === part);
  if (!config) return;
  const current = values[part] ?? config.min;
  const next = current + direction;
  values[part] = next > config.max ? config.min : next < config.min ? config.max : next;
  if (values.minutes === undefined) values.minutes = 0;
  if (props.useSeconds && values.seconds === undefined) values.seconds = 0;
  commit();
};

const setPeriod = (value: 'AM' | 'PM') => {
  period.value = value;
  if (values.hours === undefined) values.hours = 12;
  if (values.minutes === undefined) values.minutes = 0;
  commit();
};
</script>
