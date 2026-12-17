<template>
  <Collapse
    v-if="input.layout.value.visible && entries.length"
    :class="input.styles.categorization.root"
    v-bind="input.antdvProps('Collapse')"
    :accordion="false"
    :active-key="activeKey ? [activeKey] : []"
    @update:active-key="
      select(Array.isArray($event) ? $event[$event.length - 1]?.toString() : $event?.toString())
    "
  >
    <template #expandIcon>
      <RightOutlined aria-hidden="true" class="jsonforms-category-arrow" />
    </template>
    <CollapsePanel
      v-for="entry in entries"
      :key="entry.key"
      v-collapse-panel-accessibility="{
        label: entry.category.label || entry.name || `Category ${entry.originalIndex + 1}`,
        contentId: `${accordionId}-panel-${entry.key}`,
      }"
      @keydown.space="activateCollapseHeader"
    >
      <template #header>
        {{ entry.category.label }}
        <ContainerValidationIndicator
          :element="entry.category.uischema"
          :path="input.layout.value.path"
        />
      </template>
      <SectionValidationSummary :layout="input.layout.value" :element="entry.category.uischema" />
      <DispatchRenderer
        v-bind="
          layoutChildDispatchProps(input.layout, entry.category.uischema, entry.originalIndex)
        "
        :key="entry.key"
      />
    </CollapsePanel>
  </Collapse>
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
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { RightOutlined } from '@ant-design/icons-vue';
import { Collapse, CollapsePanel } from 'ant-design-vue';
import { useId } from 'vue';
import { useAntdvLayout } from '../util';
import {
  activateCollapseHeader,
  collapsePanelAccessibility as vCollapsePanelAccessibility,
} from './common';

const props = defineProps(rendererProps<Layout>());
const selection = useCategorySelection(props, true);
const input = useAntdvLayout(selection);
const { entries, activeKey, select } = selection;
const accordionId = useId();
</script>

<style scoped>
.jsonforms-category-arrow {
  transition: transform 0.2s ease;
}
:deep([aria-expanded='true']) .jsonforms-category-arrow {
  transform: rotate(90deg);
}
</style>
