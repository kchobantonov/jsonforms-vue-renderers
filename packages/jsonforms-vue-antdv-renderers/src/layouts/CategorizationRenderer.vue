<template>
  <Tabs
    v-if="input.layout.value.visible"
    v-model:active-key="activeKey"
    :class="input.styles.categorization.root"
    v-bind="input.antdvProps('Tabs')"
  >
    <TabPane
      v-for="entry in visibleCategoriesWithIndex"
      :key="String(entry.originalIndex)"
      :tab="entry.category.value.label"
      v-bind="input.antdvProps('TabPane[' + entry.originalIndex + ']')"
    >
      <DispatchRenderer
        v-bind="dispatchProps(input.layout, entry.category.value.uischema, entry.originalIndex)"
      />
    </TabPane>
  </Tabs>
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCategorization,
  type RendererProps,
} from '@jsonforms/vue';
import { TabPane, Tabs } from 'ant-design-vue';
import { computed, ref, watch } from 'vue';
import { useAntdvLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useAntdvLayout(useJsonFormsCategorization(props as RendererProps<Categorization>));
const activeKey = ref('0');
const visibleCategoriesWithIndex = computed(() =>
  input.categories
    .map((category, originalIndex) => ({ category, originalIndex }))
    .filter((entry) => entry.category.value.visible),
);

watch(
  visibleCategoriesWithIndex,
  (visibleCategories) => {
    if (
      visibleCategories.length > 0 &&
      !visibleCategories.some((entry) => String(entry.originalIndex) === activeKey.value)
    ) {
      activeKey.value = String(visibleCategories[0].originalIndex);
    }
  },
  { immediate: true },
);
</script>
