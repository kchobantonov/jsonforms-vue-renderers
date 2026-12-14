<template>
  <div
    class="jsonforms-mixed-type-row"
    :class="{ 'has-action': $slots.action, 'has-value': $slots.value }"
  >
    <div class="jsonforms-mixed-type-field"><slot /></div>
    <slot name="action" />
    <div v-if="$slots.value" class="jsonforms-mixed-type-value"><slot name="value" /></div>
  </div>
</template>

<style scoped>
.jsonforms-mixed-type-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.has-action {
  max-inline-size: 18rem;
}

.jsonforms-mixed-type-field {
  flex: 1 1 auto;
  min-inline-size: 0;
}

.has-value {
  flex-wrap: wrap;
  gap: 0.75rem;
}

.has-value .jsonforms-mixed-type-field {
  flex: 0 1 10rem;
}

.jsonforms-mixed-type-value {
  flex: 1 0 min(100%, 12rem);
  min-inline-size: 0;
}
</style>
