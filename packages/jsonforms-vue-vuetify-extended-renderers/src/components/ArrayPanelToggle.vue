<template>
  <VBtn
    v-if="toggle.visible"
    variant="text"
    density="compact"
    :icon="toggle.expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
    v-bind="attributes"
    @click="panel.toggle()"
  />
</template>

<script setup lang="ts">
import { VBtn } from 'vuetify/components';
import {
  useArrayPanelToggle,
  type ArrayPanelState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed } from 'vue';

const props = defineProps<{ panel: ArrayPanelState; label?: string }>();
const toggle = useArrayPanelToggle(
  () => props.panel,
  () => props.label,
);
const attributes = computed(() => ({
  'data-array-panel-toggle': '',
  'aria-expanded': toggle.value.expanded,
  'aria-controls': toggle.value.controls,
  'aria-label': toggle.value.label,
  title: toggle.value.label,
}));
</script>
