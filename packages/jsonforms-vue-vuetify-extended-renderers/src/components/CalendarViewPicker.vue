<template>
  <VDatePicker
    v-if="view === 'day'"
    v-bind="$attrs"
    :model-value="modelValue"
    :min="min"
    :max="max"
    :disabled="disabled"
    :readonly="readonly"
    :allowed-dates="allowedDates"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </VDatePicker>
  <VCard v-else :class="$attrs.class" :style="$attrs.style">
    <VCardTitle v-if="$attrs.title">{{ $attrs.title }}</VCardTitle>
    <CalendarPeriodPicker
      :view="view"
      :value="date"
      :min="min"
      :max="max"
      :disabled="disabled || readonly"
      :locale="locale.current.value"
      :allows="allows"
      :button="VBtn"
      :navigation-props="{ variant: 'text', icon: true, size: 'small' }"
      :option-props="{ variant: 'text', size: 'small' }"
      :selected-props="{ variant: 'tonal', color: 'primary' }"
      @select="emit('update:modelValue', dayjs($event).toDate())"
    />
    <VCardActions v-if="$slots.actions" class="justify-end"><slot name="actions" /></VCardActions>
  </VCard>
</template>

<script setup lang="ts">
import { CalendarPeriodPicker } from '@chobantonov/jsonforms-vue-extended-renderers';
import dayjs from 'dayjs';
import { computed, inject } from 'vue';
import { useLocale } from 'vuetify';
import { VBtn, VCard, VCardActions, VCardTitle, VDatePicker } from 'vuetify/components';
import { useAllowedCalendarDates, type CalendarDateRule } from '../util/allowedCalendarDates';
import { calendarViewKey } from '../util/calendarView';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  view?: 'day' | 'month' | 'year';
  modelValue?: Date | string | null;
  min?: string;
  max?: string;
  disabled?: boolean;
  readonly?: boolean;
  allowedDates?: CalendarDateRule;
}>();
const emit = defineEmits<{ 'update:modelValue': [date: unknown] }>();
const inherited = inject(calendarViewKey, undefined);
const view = computed(() => props.view ?? inherited?.value ?? 'day');
const date = computed(() =>
  props.modelValue ? dayjs(props.modelValue).format('YYYY-MM-DD') : undefined,
);
const locale = useLocale();
const allows = useAllowedCalendarDates(() => props.allowedDates);
</script>
