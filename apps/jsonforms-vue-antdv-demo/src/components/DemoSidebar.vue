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
      :examples="examples"
      :active-example="activeExample"
      @select="select"
    />
  </DemoDrawer>
  <aside v-else-if="open" class="sidebar" :inert="inert">
    <ExampleNavigation
      v-model="search"
      :examples="examples"
      :active-example="activeExample"
      @select="select"
    />
  </aside>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import DemoDrawer from './DemoDrawer.vue';
import ExampleNavigation from './ExampleNavigation.vue';

const props = defineProps<{
  examples: ReadonlyArray<{ name: string; label: string }>;
  activeExample: string;
  compact: boolean;
  rtl: boolean;
  inert: boolean;
}>();
const emit = defineEmits<{ select: [name: string]; restoreFocus: [] }>();
const open = defineModel<boolean>('open', { required: true });
const search = ref('');

function select(name: string) {
  emit('select', name);
  if (props.compact) open.value = false;
}
</script>
