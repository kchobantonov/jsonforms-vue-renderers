<template>
  <div class="jsonforms-antdv-calendar-panel">
    <CalendarPeriodPicker
      v-if="view !== 'day'"
      :view="view"
      :value="value"
      :min="bounds.min"
      :max="bounds.max"
      :button="Button"
      :navigation-props="{ type: 'text', shape: 'circle' }"
      :option-props="{ type: 'text' }"
      :selected-props="{ type: 'primary' }"
      @mousedown.stop
      @select="$emit('select', $event)"
    />
    <slot />
    <p v-if="message" class="jsonforms-antdv-calendar-message" role="status">{{ message }}</p>
  </div>
</template>

<script setup lang="ts">
import { CalendarPeriodPicker } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from 'ant-design-vue';

defineProps<{
  view: 'day' | 'month' | 'year';
  value?: string;
  bounds: { min?: string; max?: string };
  message?: string;
}>();
defineEmits<{ select: [date: string] }>();
</script>

<style scoped>
.jsonforms-antdv-calendar-panel {
  display: flex;
  flex-wrap: wrap;
}
.jsonforms-antdv-calendar-panel:has(.jsonforms-calendar-period) :deep(.ant-picker-date-panel) {
  display: none;
}
.jsonforms-antdv-calendar-message {
  flex-basis: 100%;
  padding: 0.25rem 0.75rem;
  color: var(--ant-color-error, #a61d24);
}
</style>
