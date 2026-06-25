<template>
  <ValidationBadge v-if="errors && errors.length > 0" :errors="errors" floating>
    <i class="pi pi-exclamation-circle jsonforms-primevue-validation-icon"></i>
  </ValidationBadge>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import type { ErrorObject } from 'ajv';
import ValidationBadge from './ValidationBadge.vue';

const controlRenderer = defineComponent({
  name: 'validation-icon',
  components: {
    ValidationBadge,
  },
  props: {
    errors: {
      required: true,
      type: Array as PropType<ErrorObject[]>,
    },
  },
});

export default controlRenderer;
</script>

<style scoped>
.jsonforms-primevue-validation-icon {
  align-items: center;
  color: var(--p-badge-danger-background);
  display: flex;
  height: 2rem;
  justify-content: center;
  width: 2rem;
}
</style>
