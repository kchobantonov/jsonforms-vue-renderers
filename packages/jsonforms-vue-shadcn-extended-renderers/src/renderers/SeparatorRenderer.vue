<template>
  <Separator v-bind="$props" v-slot="{ orientation }">
    <SeparatorPrimitive
      class="jsonforms-separator jsonforms-shadcn-separator"
      :orientation="orientation"
      :aria-orientation="orientation"
      :decorative="false"
    />
  </Separator>
</template>

<script setup lang="ts">
import { SeparatorRenderer as Separator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { Separator as SeparatorPrimitive } from 'reka-ui';

defineProps(rendererProps<Layout>());
</script>

<style scoped>
.jsonforms-shadcn-separator {
  background-color: var(--border, currentColor);
}

.jsonforms-shadcn-separator[data-orientation='horizontal'] {
  height: 1px;
}

.jsonforms-shadcn-separator[data-orientation='vertical'] {
  width: 1px;
}
</style>
