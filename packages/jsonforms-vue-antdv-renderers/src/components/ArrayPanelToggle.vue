<template>
  <Button v-if="toggle.visible" type="text" v-bind="toggle.attributes" @click="panel.toggle()">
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

const props = defineProps<{ panel: ArrayPanelState; label?: string }>();
const toggle = useArrayPanelToggle(
  () => props.panel,
  () => props.label,
);
</script>
