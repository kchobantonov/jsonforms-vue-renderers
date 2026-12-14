<template>
  <nav :aria-label="t('mixed.valuePath', 'Value path')">
    <VBreadcrumbs tag="ol" density="compact" class="pa-0 mb-3">
      <template v-for="(item, index) in items" :key="item.id">
        <VBreadcrumbsDivider v-if="index > 0" aria-hidden="true" />
        <VBreadcrumbsItem v-bind="itemProps(item, index)">
          <JsonTypeIcon
            v-if="item.rootType"
            :type="item.rootType"
            v-bind="index < items.length - 1 ? { 'aria-label': t('mixed.root', 'Root') } : {}"
          />
          <template v-else>{{ item.label }}</template>
        </VBreadcrumbsItem>
      </template>
    </VBreadcrumbs>
  </nav>
</template>

<script setup lang="ts">
import { JsonTypeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { MixedTreeBreadcrumb } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { VBreadcrumbs, VBreadcrumbsDivider, VBreadcrumbsItem } from 'vuetify/components';

const props = defineProps<{ items: MixedTreeBreadcrumb[] }>();
const emit = defineEmits<{ navigate: [segments: string[]] }>();
const t = useTranslator();

function itemProps(item: MixedTreeBreadcrumb, index: number) {
  if (index === props.items.length - 1) return { active: true };
  return {
    href: '#',
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      emit('navigate', item.segments);
    },
  };
}
</script>
