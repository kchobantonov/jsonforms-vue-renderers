<template>
  <div v-show="!panel.collapsed.value" :id="panel.contentId" data-array-panel-body><slot /></div>
</template>

<script setup lang="ts">
import type { ArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
defineProps<{ panel: ArrayPanelState }>();
</script>
