<template>
  <Button v-if="toggle.visible" type="text" v-bind="attributes" @click="panel.toggle()">
    <template #icon><DownOutlined v-if="toggle.expanded" /><RightOutlined v-else /></template>
  </Button>
</template>

<script setup lang="ts">
import { Button } from 'ant-design-vue';
import { DownOutlined, RightOutlined } from '@ant-design/icons-vue';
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
