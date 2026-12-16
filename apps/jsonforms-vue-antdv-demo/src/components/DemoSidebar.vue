<template>
  <DemoDrawer
    v-if="compact"
    v-model:open="open"
    :placement="rtl ? 'right' : 'left'"
    title="Examples"
    width="min(22rem, 90vw)"
    @restore-focus="emit('restoreFocus')"
  >
    <ExampleNavigation
      v-model="search"
      v-model:source="source"
      :matches="matches"
      :active-example="activeExample"
      @select="select"
    />
  </DemoDrawer>
  <aside v-else-if="open" class="sidebar" :inert="inert">
    <ExampleNavigation
      v-model="search"
      v-model:source="source"
      :matches="matches"
      :active-example="activeExample"
      @select="select"
    />
  </aside>
</template>

<script setup lang="ts">
import { useExampleFilter, type ExampleLink } from '@chobantonov/jsonforms-vue-demo-common';
import DemoDrawer from './DemoDrawer.vue';
import ExampleNavigation from './ExampleNavigation.vue';

const props = defineProps<{
  examples: readonly ExampleLink[];
  activeExample: string;
  compact: boolean;
  rtl: boolean;
  inert: boolean;
}>();
const emit = defineEmits<{ select: [name: string]; restoreFocus: [] }>();
const open = defineModel<boolean>('open', { required: true });
const { search, source, matches } = useExampleFilter(() => props.examples);

function select(name: string) {
  emit('select', name);
  if (props.compact) open.value = false;
}
</script>
