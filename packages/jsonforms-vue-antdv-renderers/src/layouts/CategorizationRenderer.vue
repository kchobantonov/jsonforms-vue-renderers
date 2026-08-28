<template>
  <div v-if="input.layout.value.visible" :class="input.styles.categorization.root">
    <Tabs v-model:active-key="activeKey" v-bind="input.antdvProps('Tabs')">
      <TabPane
        v-for="entry in visibleCategoriesWithIndex"
        :key="String(entry.originalIndex)"
        :tab="entry.category.value.label"
        v-bind="input.antdvProps('TabPane[' + entry.originalIndex + ']')"
      />
    </Tabs>
    <!-- Keep potentially large renderer trees outside AntDV's measured tab navigation. -->
    <DispatchRenderer
      v-if="activeCategory"
      v-bind="
        dispatchProps(
          input.layout,
          activeCategory.category.value.uischema,
          activeCategory.originalIndex,
        )
      "
    />
  </div>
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
const activeCategory = computed(() =>
  visibleCategoriesWithIndex.value.find((entry) => String(entry.originalIndex) === activeKey.value),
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
