<template>
  <div data-slot="field-separator" class="jsonforms-shadcn-field-separator">
    <span v-if="$slots.default"><slot /></span>
  </div>
</template>
