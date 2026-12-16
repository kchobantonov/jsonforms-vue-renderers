<template>
  <VBtn
    v-if="toggle.visible"
    variant="text"
    density="compact"
    :icon="toggle.expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
    v-bind="toggle.attributes"
    @click="panel.toggle()"
  />
</template>

<script setup lang="ts">
import { VBtn } from 'vuetify/components';
import {
  useArrayPanelToggle,
  type ArrayPanelState,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ panel: ArrayPanelState; label?: string }>();
const toggle = useArrayPanelToggle(
  () => props.panel,
  () => props.label,
);
</script>
