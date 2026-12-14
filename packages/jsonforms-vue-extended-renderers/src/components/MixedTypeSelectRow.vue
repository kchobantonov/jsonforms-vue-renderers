<template>
  <div class="jsonforms-mixed-type-row" :class="{ 'has-action': $slots.action }">
    <div class="jsonforms-mixed-type-field"><slot /></div>
    <slot name="action" />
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
</style>
