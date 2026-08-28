<template>
  <TabsTrigger data-slot="tabs-trigger" class="jsonforms-shadcn-tab-trigger" :value="value">
    <slot />
  </TabsTrigger>
</template>

<script setup lang="ts">
import { TabsTrigger } from 'reka-ui';

defineProps<{ value: string | number }>();
</script>
