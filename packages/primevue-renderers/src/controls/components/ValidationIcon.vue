<template>
  <ValidationBadge v-if="errors && errors.length > 0" :errors="errors" floating>
    <i
      class="pi pi-exclamation-circle w-8 h-8 flex items-center justify-center"
      :style="{ color: 'var(--p-badge-danger-background)' }"
    ></i>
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
