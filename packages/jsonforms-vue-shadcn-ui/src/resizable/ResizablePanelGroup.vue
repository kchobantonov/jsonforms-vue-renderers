<template>
  <SplitterGroup
    data-slot="resizable-panel-group"
    class="jsonforms-shadcn-resizable-panel-group"
    :direction="direction"
  >
    <slot />
  </SplitterGroup>
</template>

<script setup lang="ts">
import { SplitterGroup } from 'reka-ui';

withDefaults(defineProps<{ direction?: 'horizontal' | 'vertical' }>(), {
  direction: 'horizontal',
});
</script>
