<template>
  <div :class="fieldClass">
    <label
      :class="labelClass"
      :data-required="required"
      :for="id"
    >
      {{ label }}
    </label>
    <div
      class="jsonforms-mixed-type-selector-control"
      :class="{ 'jsonforms-mixed-type-selector-control-valued': value !== '' }"
    >
      <select
        :id="id"
        :class="selectClass"
        :disabled="disabled"
        :aria-invalid="invalid ? 'true' : undefined"
        :value="value"
        @change="$emit('change', ($event.target as HTMLSelectElement).value)"
        @focus="$emit('focus')"
        @blur="$emit('blur')"
      >
        <option v-if="clearable" value=""></option>
        <option
          v-for="item in items"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </option>
      </select>
      <button
        v-if="clearable && value !== ''"
        type="button"
        class="jsonforms-mixed-type-selector-clear"
        :disabled="disabled"
        aria-label="Clear value"
        title="Clear value"
        @mousedown.prevent
        @click.stop="$emit('change', '')"
      >
        <MixedTreeIcon name="x" :size="13" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import MixedTreeIcon from './MixedTreeIcon.vue';

defineProps<{
  id: string;
  label: string;
  value: string;
  items: Array<{ value: string; label: string }>;
  fieldClass?: string;
  labelClass?: string;
  selectClass?: string;
  required?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}>();

defineEmits<{
  change: [value: string];
  focus: [];
  blur: [];
}>();
</script>

<style scoped>
.jsonforms-mixed-type-selector-control {
  position: relative;
  width: min(100%, 18rem);
  min-width: 0;
}

.jsonforms-mixed-type-selector-control select {
  width: 100%;
}

.jsonforms-mixed-type-selector-control-valued select {
  padding-inline-end: 3.5rem;
}

.jsonforms-mixed-type-selector-clear {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 1.8rem;
  display: inline-grid;
  width: 1.35rem;
  height: 1.35rem;
  place-items: center;
  margin: auto;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 0.25rem;
  background: transparent;
  color: currentColor;
  cursor: pointer;
  opacity: 0;
  transition: opacity 120ms ease, border-color 120ms ease, background 120ms ease;
}

.jsonforms-mixed-type-selector-control:hover .jsonforms-mixed-type-selector-clear,
.jsonforms-mixed-type-selector-control:focus-within .jsonforms-mixed-type-selector-clear {
  opacity: 0.72;
}

.jsonforms-mixed-type-selector-clear:hover,
.jsonforms-mixed-type-selector-clear:focus-visible {
  border-color: currentColor;
  background: color-mix(in srgb, currentColor 10%, transparent);
  opacity: 1;
  outline: none;
}
</style>
