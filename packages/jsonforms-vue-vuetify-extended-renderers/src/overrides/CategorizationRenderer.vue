<template>
  <VContainer v-if="layout.visible" :class="styles.categorization.root">
    <VRow v-bind="vuetifyProps('v-row')" :class="{ 'flex-nowrap': vertical }">
      <component
        :is="vertical ? VCol : 'div'"
        :class="vertical ? 'flex-shrink-1 flex-grow-0 pa-0' : 'w-100'"
        v-bind="vertical ? vuetifyProps('v-col.v-tabs') : {}"
      >
        <VTabs v-model="active" :direction="direction" v-bind="vuetifyProps('v-tabs')">
          <VTab v-for="{ category, key } in categories" :key="key" :value="key">
            {{ category.label }}
            <ContainerValidationIndicator :element="category.uischema" :path="layout.path" />
          </VTab>
        </VTabs>
      </component>
      <component
        :is="vertical ? VCol : 'div'"
        class="w-100"
        v-bind="vertical ? vuetifyProps('v-col.v-window') : {}"
      >
        <VWindow v-model="active" :direction="direction" v-bind="vuetifyProps('v-window')">
          <VWindowItem v-for="{ category, key } in categories" :key="key" :value="key">
            <SectionValidationSummary :layout="layout" :element="category.uischema" />
            <DispatchRenderer v-bind="categoryProps(category.uischema)" />
          </VWindowItem>
        </VWindow>
      </component>
    </VRow>
  </VContainer>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VCol, VContainer, VRow, VTab, VTabs, VWindow, VWindowItem } from 'vuetify/components';
import { useVuetifyCategories } from './useVuetifyCategories';

const props = defineProps(rendererProps<Layout>());
const { layout, styles, vuetifyProps, categories, active, vertical, direction, categoryProps } =
  useVuetifyCategories(props);
</script>
