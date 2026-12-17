<template>
  <div v-if="input.layout.value.visible" :class="input.styles.categorization.root">
    <Tabs
      :active-key="activeKey ?? ''"
      :tab-position="input.appliedOptions.value.vertical === true ? 'left' : 'top'"
      v-bind="input.antdvProps('Tabs')"
      @update:active-key="select(String($event))"
    >
      <TabPane
        v-for="entry in entries"
        :key="entry.key"
        :tab="withIndicator(entry.category)"
        v-bind="input.antdvProps('TabPane[' + entry.originalIndex + ']')"
      />
    </Tabs>
    <!-- Keep potentially large renderer trees outside AntDV's measured tab navigation. -->
    <SectionValidationSummary
      v-if="activeEntry"
      :key="'summary-' + activeEntry.key"
      :layout="input.layout.value"
      :element="activeEntry.category.uischema"
    />
    <DispatchRenderer
      v-if="activeEntry"
      v-bind="
        layoutChildDispatchProps(
          input.layout,
          activeEntry.category.uischema,
          activeEntry.originalIndex,
        )
      "
      :key="activeEntry.key"
    />
  </div>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useCategorySelection,
  layoutChildDispatchProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type Categorization, type UISchemaElement } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { TabPane, Tabs } from 'ant-design-vue';
import { h } from 'vue';
import { useAntdvLayout } from '../util';

const props = defineProps(rendererProps<Categorization>());
const selection = useCategorySelection(props as RendererProps<Categorization>);
const input = useAntdvLayout(selection);
const { entries, activeKey, select, activeEntry } = selection;
function withIndicator(category: { label?: string; uischema: UISchemaElement }) {
  return h('span', [
    category.label,
    h(ContainerValidationIndicator, { element: category.uischema, path: input.layout.value.path }),
  ]);
}
</script>
