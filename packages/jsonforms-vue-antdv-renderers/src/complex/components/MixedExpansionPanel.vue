<template>
  <Collapse
    :active-key="activeKeys"
    :collapsible="collapsible ? undefined : 'disabled'"
    class="jsonforms-antdv-mixed-panel"
    :class="{ 'jsonforms-antdv-mixed-tree-panel': tree }"
    expand-icon-position="end"
    @change="updateExpanded"
  >
    <CollapsePanel key="value" :show-arrow="collapsible" @keydown.space="activateCollapseHeader">
      <template #header>
        <div @click.stop @keypress.stop>
          <slot name="selector" />
        </div>
      </template>
      <slot />
    </CollapsePanel>
  </Collapse>
</template>

<script setup lang="ts">
import { Collapse, CollapsePanel } from 'ant-design-vue';
import { computed } from 'vue';
import { activateCollapseHeader } from '../../layouts/common';

defineProps<{ collapsible: boolean; tree: boolean }>();
const expanded = defineModel<boolean>({ required: true });
const activeKeys = computed(() => (expanded.value ? ['value'] : []));

function updateExpanded(keys: string | number | Array<string | number>) {
  expanded.value = Array.isArray(keys) && keys.includes('value');
}
</script>

<style scoped>
.jsonforms-antdv-mixed-panel {
  min-width: 0;
}
</style>
