<template>
  <button type="button" class="jsonforms-recursive-child-link" @click="navigation?.select(path)">
    {{ navigation?.label(path) }}
  </button>
</template>

<script setup lang="ts">
import { rendererProps } from '@jsonforms/vue';
import { inject } from 'vue';
import { recursiveTreeNavigation } from '@chobantonov/jsonforms-vue-renderer-common';

defineProps(rendererProps());
const navigation = inject(recursiveTreeNavigation);
</script>

<style scoped>
.jsonforms-recursive-child-link {
  color: inherit;
  background: transparent;
  border: 0;
  padding: 0.25rem;
  text-align: start;
  text-decoration: underline;
  cursor: pointer;
}
</style>
