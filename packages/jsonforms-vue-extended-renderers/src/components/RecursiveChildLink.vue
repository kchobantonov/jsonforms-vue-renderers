<template>
  <component
    :is="widgets?.button ?? 'button'"
    v-bind="widgets?.buttonProps.link ?? { type: 'button' }"
    :class="{ 'jsonforms-recursive-child-link': !widgets }"
    @click="navigation?.select(path)"
  >
    {{ navigation?.label(path) }}
  </component>
</template>

<script setup lang="ts">
import { rendererProps } from '@jsonforms/vue';
import { inject } from 'vue';
import { recursiveTreeNavigation } from '@chobantonov/jsonforms-vue-renderer-common';
import { recursiveTreeWidgets } from '../util/recursiveTreeWidgets';

defineProps(rendererProps());
const navigation = inject(recursiveTreeNavigation);
const widgets = inject(recursiveTreeWidgets, undefined);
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
