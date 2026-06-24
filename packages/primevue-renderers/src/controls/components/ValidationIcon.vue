<template>
  <ValidationBadge v-if="errors && errors.length > 0" :errors="errors" floating>
    <i
      class="pi pi-exclamation-circle"
      :style="iconStyle"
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
  computed: {
    iconStyle(): Record<string, string> {
      return {
        alignItems: 'center',
        color: 'var(--p-badge-danger-background)',
        display: 'flex',
        height: '2rem',
        justifyContent: 'center',
        width: '2rem',
      };
    },
  },
});

export default controlRenderer;
</script>
