<template>
  <VTreeview
    v-model:opened="expanded"
    class="recursive-tree-navigation"
    :items="items"
    item-value="key"
    :item-props="itemProps"
    :activated="[selectedKey]"
    :open-on-click="false"
    active-strategy="single-independent"
    density="compact"
    activatable
    @update:activated="select"
    @keydown.capture="focusTreeParentInShadow"
  >
    <template #toggle="{ props: toggle, item }">
      <VBtn
        v-bind="toggle"
        :aria-label="
          expanded.includes(item.key) ? t('tree.collapse', 'Collapse') : t('tree.expand', 'Expand')
        "
        :tabindex="0"
        size="x-small"
      />
    </template>
    <template #title="{ item }"><slot :item="item" /></template>
  </VTreeview>
</template>

<script setup lang="ts">
import type { RecursiveTreeViewProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useTranslator } from '@jsonforms/vue';
import { VBtn, VTreeview } from 'vuetify/components';
import { focusTreeParentInShadow } from '../../util/focusTreeParentInShadow';

defineProps<RecursiveTreeViewProps>();
const expanded = defineModel<string[]>('expanded', { required: true });
const emit = defineEmits<{ select: [key: string] }>();
const t = useTranslator();
const itemProps = ({ title }: Record<string, unknown>) => ({ 'aria-label': title });

function select([key]: string[]) {
  if (key != null) emit('select', key);
}
</script>

<style scoped>
.recursive-tree-navigation {
  background: transparent;
}
</style>
