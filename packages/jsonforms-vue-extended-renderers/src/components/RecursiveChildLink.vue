<template>
  <component
    :is="widgets?.button ?? 'button'"
    v-bind="widgets?.buttonProps.link ?? { type: 'button' }"
    :class="{ 'jsonforms-recursive-child-link': !widgets }"
    @click="navigation?.select(address)"
  >
    {{ navigation?.label(address) }}
  </component>
</template>

<script setup lang="ts">
import { rendererProps } from '@jsonforms/vue';
import { computed, inject } from 'vue';
import { recursiveTreeNavigation } from '@chobantonov/jsonforms-vue-renderer-common';
import { recursiveTreeWidgets } from '../util/recursiveTreeWidgets';
import { documentSegments, IsolatedDocumentKey } from '../util/isolatedDocument';

const props = defineProps(rendererProps());
const navigation = inject(recursiveTreeNavigation);
const widgets = inject(recursiveTreeWidgets, undefined);
const document = inject(IsolatedDocumentKey, undefined);
const address = computed(() => documentSegments(document, props.path));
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
