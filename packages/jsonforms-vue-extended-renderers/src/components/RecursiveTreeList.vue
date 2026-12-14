<template>
  <ul>
    <li v-for="item in items" :key="item.key">
      <slot :item="item" />
      <RecursiveTreeList v-if="item.children" :items="item.children">
        <template #default="{ item: child }"><slot :item="child" /></template>
      </RecursiveTreeList>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { RecursiveTreeItem } from '../util/recursiveTreeWidgets';

defineOptions({ inheritAttrs: false });
defineProps<{ items: RecursiveTreeItem[] }>();
defineSlots<{ default(props: { item: RecursiveTreeItem }): unknown }>();
</script>

<style scoped>
ul {
  list-style: none;
  padding-block: 0;
  padding-inline: 0;
  margin: 0;
}

li > ul {
  padding-inline-start: 1rem;
}
</style>
