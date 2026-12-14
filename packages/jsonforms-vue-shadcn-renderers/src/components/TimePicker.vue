<template>
  <div class="jsonforms-shadcn-time-picker" :class="$attrs.class">
    <div v-for="part in visibleParts" :key="part.key" class="jsonforms-shadcn-time-picker-part">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        :disabled="disabled"
        :aria-label="`Increase ${part.label.toLowerCase()}`"
        @click="adjust(part.key, 1)"
      >
        <ChevronUpIcon aria-hidden="true" />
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
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <span>{{ part.label }}</span>
    </div>

    <div v-if="showPeriod" class="jsonforms-shadcn-time-picker-period" aria-label="AM or PM">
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
import type { ClockView } from '@chobantonov/jsonforms-vue-renderer-common';
import { ChevronDownIcon, ChevronUpIcon } from '@lucide/vue';
import { computed, reactive, ref, watch } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';

defineOptions({ inheritAttrs: false });

type TimePart = ClockView;

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    min?: string;
    max?: string;
    useSeconds?: boolean;
    views?: ClockView[];
    ampm?: boolean;
    disabled?: boolean;
    trackDraft?: boolean;
  }>(),
  {
    useSeconds: false,
    ampm: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  draft: [value: string | undefined];
}>();

const values = reactive<Record<TimePart, number | undefined>>({
  hours: undefined,
  minutes: undefined,
  seconds: undefined,
});
const period = ref<'AM' | 'PM'>('AM');

const parts = computed<Array<{ key: TimePart; label: string; min: number; max: number }>>(() => [
  {
    key: 'hours',
    label: 'Hours',
    min: props.ampm ? 1 : 0,
    max: props.ampm ? 12 : 23,
  },
  { key: 'minutes', label: 'Minutes', min: 0, max: 59 },
  ...(props.useSeconds ? [{ key: 'seconds' as const, label: 'Seconds', min: 0, max: 59 }] : []),
]);

const visibleParts = computed(() =>
  parts.value.filter(({ key }) => !props.views || props.views.includes(key)),
);
const hidden = (part: TimePart) => props.views && !props.views.includes(part);
const showPeriod = computed(() => props.ampm && !hidden('hours'));

function resetClock() {
  values.hours = hidden('hours') ? (props.ampm ? 12 : 0) : undefined;
  values.minutes = hidden('minutes') ? 0 : undefined;
  values.seconds = hidden('seconds') ? 0 : undefined;
  period.value = 'AM';
}

watch(
  () => [props.modelValue, props.ampm, props.useSeconds, props.views] as const,
  ([value]) => {
    const [rawHours, rawMinutes, rawSeconds] = (value ?? '')
      .split(':')
      .map((part) => (part ? Number(part) : NaN));
    if (!Number.isFinite(rawHours) || !Number.isFinite(rawMinutes)) {
      resetClock();
      return;
    }

    period.value = rawHours >= 12 ? 'PM' : 'AM';
    values.hours = props.ampm ? rawHours % 12 || 12 : rawHours;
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
  if (props.trackDraft && props.useSeconds && values.seconds === undefined) return undefined;
  const result = `${String(hours).padStart(2, '0')}:${String(values.minutes).padStart(2, '0')}`;
  return props.useSeconds ? `${result}:${String(values.seconds ?? 0).padStart(2, '0')}` : result;
};

const isValid = (value: string) => {
  const comparable = props.useSeconds ? value : value.slice(0, 5);
  if (props.min && comparable < (props.useSeconds ? props.min : props.min.slice(0, 5)))
    return false;
  if (props.max && comparable > (props.useSeconds ? props.max : props.max.slice(0, 5)))
    return false;
  return true;
};

const commit = () => {
  const value = formatted();
  if (props.trackDraft) {
    emit('draft', value);
    return;
  }
  if (value && isValid(value)) emit('update:modelValue', value);
};

const setPart = (part: TimePart, value: string) => {
  const config = visibleParts.value.find((candidate) => candidate.key === part);
  const parsed = Number.parseInt(value, 10);
  if (props.trackDraft) {
    values[part] =
      config && /^\d+$/.test(value) && parsed >= config.min && parsed <= config.max
        ? parsed
        : undefined;
    commit();
    return;
  }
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
