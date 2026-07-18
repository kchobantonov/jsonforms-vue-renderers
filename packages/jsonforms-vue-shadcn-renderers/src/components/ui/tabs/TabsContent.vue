<template>
  <TabsContent data-slot="tabs-content" :value="value"><slot /></TabsContent>
</template>

<script setup lang="ts">
import { TabsContent } from 'reka-ui';

defineProps<{ value: string | number }>();
</script>
