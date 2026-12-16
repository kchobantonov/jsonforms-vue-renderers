<template>
  <VExpansionPanels
    v-if="layout.visible && entries.length"
    :class="styles.categorization.root"
    v-bind="vuetifyProps('v-expansion-panels')"
    :multiple="false"
    :mandatory="false"
    :model-value="activeKey ?? null"
    @update:model-value="select(typeof $event === 'string' ? $event : undefined)"
  >
    <VExpansionPanel v-for="{ category, key } in entries" :key="key" :value="key">
      <VExpansionPanelTitle :id="`${id}-title-${key}`" :aria-controls="`${id}-body-${key}`">
        {{ category.label }}
        <ContainerValidationIndicator :element="category.uischema" :path="layout.path" />
      </VExpansionPanelTitle>
      <VExpansionPanelText
        :id="`${id}-body-${key}`"
        role="region"
        :aria-labelledby="`${id}-title-${key}`"
        eager
      >
        <SectionValidationSummary :layout="layout" :element="category.uischema" />
        <DispatchRenderer
          :schema="layout.schema"
          :uischema="category.uischema"
          :path="layout.path"
          :enabled="layout.enabled"
          :readonly="layout.readonly"
          :renderers="layout.renderers"
          :cells="layout.cells"
        />
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useCategorySelection } from '@chobantonov/jsonforms-vue-renderer-common';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { useId } from 'vue';
import {
  VExpansionPanel,
  VExpansionPanels,
  VExpansionPanelText,
  VExpansionPanelTitle,
} from 'vuetify/components';

const props = defineProps(rendererProps<Layout>());
const selection = useCategorySelection(props, true);
const { layout, styles, vuetifyProps } = useVuetifyLayout(selection);
const { entries, activeKey, select } = selection;
const id = useId();
</script>
