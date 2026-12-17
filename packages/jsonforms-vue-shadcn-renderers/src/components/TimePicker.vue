<template>
  <div class="jsonforms-shadcn-time-picker" :class="$attrs.class">
    <div v-for="part in visibleParts" :key="part.key" class="jsonforms-shadcn-time-picker-part">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        :disabled="disabled"
        :aria-label="partActionLabel(part.key, 'increase')"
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
        :aria-label="partActionLabel(part.key, 'decrease')"
        @click="adjust(part.key, -1)"
      >
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <span>{{ part.label }}</span>
    </div>

    <div
      v-if="showPeriod"
      class="jsonforms-shadcn-time-picker-period"
      role="group"
      :aria-label="translate('temporal.period', 'AM or PM')"
    >
      <Button
        type="button"
        :variant="period === 'AM' ? 'default' : 'outline'"
        size="sm"
        :disabled="disabled"
        :aria-pressed="period === 'AM'"
        @click="setPeriod('AM')"
      >
        {{ translate('temporal.am', 'AM') }}
      </Button>
      <Button
        type="button"
        :variant="period === 'PM' ? 'default' : 'outline'"
        size="sm"
        :disabled="disabled"
        :aria-pressed="period === 'PM'"
        @click="setPeriod('PM')"
      >
        {{ translate('temporal.pm', 'PM') }}
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ClockView } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { ChevronDownIcon, ChevronUpIcon } from '@lucide/vue';
import { computed, reactive, ref, watch } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';

defineOptions({ inheritAttrs: false });

type TimePart = ClockView;

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    resetToken?: number;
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

const t = useTranslator(true);
const translate = (key: string, fallback: string) => t?.value(key, fallback) ?? fallback;
const partNames = { hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' };
function partActionLabel(part: TimePart, action: 'increase' | 'decrease') {
  const prefix = action === 'increase' ? 'Increase' : 'Decrease';
  return translate(`temporal.${action}${partNames[part]}`, `${prefix} ${part}`);
}

const values = reactive<Record<TimePart, number | string | undefined>>({
  hours: undefined,
  minutes: undefined,
  seconds: undefined,
});
const period = ref<'AM' | 'PM'>('AM');

const limits = computed(() => ({
  hours: { min: props.ampm ? 1 : 0, max: props.ampm ? 12 : 23 },
  minutes: { min: 0, max: 59 },
  seconds: { min: 0, max: 59 },
}));

const hidden = (part: TimePart) => props.views && !props.views.includes(part);
const displayHour = (hour: number) => (props.ampm ? hour % 12 || 12 : hour);
const visibleParts = computed(() =>
  (Object.keys(partNames) as TimePart[])
    .filter((part) => !hidden(part) && (part !== 'seconds' || props.useSeconds))
    .map((key) => ({
      key,
      ...limits.value[key],
      label: translate(`temporal.${key}`, partNames[key]),
    })),
);
const showPeriod = computed(() => props.ampm && !hidden('hours'));

function resetClock() {
  values.hours = hidden('hours') ? displayHour(0) : undefined;
  values.minutes = hidden('minutes') ? 0 : undefined;
  values.seconds = hidden('seconds') ? 0 : undefined;
  period.value = 'AM';
}

function readClockModel(value?: string) {
  const [hours, minutes, seconds] = (value ?? '').split(':').map((part) => Number(part || NaN));
  if (![hours, minutes].every(Number.isFinite)) return;
  return { hours, minutes, seconds: Number.isFinite(seconds) ? seconds : 0 };
}

watch(
  [() => props.modelValue, () => props.resetToken, () => props.ampm],
  ([value]) => {
    const clock = readClockModel(value);
    if (!clock) {
      resetClock();
      return;
    }

    period.value = clock.hours >= 12 ? 'PM' : 'AM';
    values.hours = displayHour(clock.hours);
    values.minutes = clock.minutes;
    values.seconds = clock.seconds;
  },
  { immediate: true },
);

function readPart(part: TimePart) {
  const text = String(values[part]);
  if (!/^\d+$/.test(text)) return undefined;
  const number = Number(text);
  const { min, max } = limits.value[part];
  return number >= min && number <= max ? number : undefined;
}

const padPart = (value: number) => String(value).padStart(2, '0');

function formattedSeconds() {
  const seconds = readPart('seconds');
  return props.trackDraft && seconds === undefined ? undefined : padPart(seconds ?? 0);
}

const formatted = () => {
  const hours = readPart('hours');
  const minutes = readPart('minutes');
  if (hours === undefined || minutes === undefined) return undefined;
  const hour24 = props.ampm ? (hours % 12) + (period.value === 'PM' ? 12 : 0) : hours;
  const result = `${padPart(hour24)}:${padPart(minutes)}`;
  if (!props.useSeconds) return result;
  const seconds = formattedSeconds();
  if (seconds !== undefined) return `${result}:${seconds}`;
};

const atPrecision = (value: string) => (props.useSeconds ? value : value.slice(0, 5));
const isValid = (value: string) => {
  const comparable = atPrecision(value);
  return (
    (!props.min || comparable >= atPrecision(props.min)) &&
    (!props.max || comparable <= atPrecision(props.max))
  );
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
  if (props.trackDraft) {
    values[part] = value || undefined;
  } else {
    const { min, max } = limits.value[part];
    const parsed = Number.parseInt(value, 10);
    values[part] = Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : undefined;
  }
  commit();
};

const adjust = (part: TimePart, direction: 1 | -1) => {
  const { min, max } = limits.value[part];
  const current = readPart(part) ?? min;
  const positions = max - min + 1;
  values[part] = min + ((current - min + direction + positions) % positions);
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
