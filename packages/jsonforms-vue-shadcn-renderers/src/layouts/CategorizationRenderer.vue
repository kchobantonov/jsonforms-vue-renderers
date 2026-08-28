<template>
  <Tabs
    v-if="input.layout.value.visible"
    :model-value="active"
    :class="input.styles.categorization.root"
    v-bind="input.shadcnProps('TabsRoot')"
    @update:model-value="active = String($event)"
  >
    <TabsList class="jsonforms-shadcn-tabs-list" v-bind="input.shadcnProps('TabsList')">
      <TabsTrigger
        v-for="entry in visibleCategoriesWithIndex"
        :key="'tab-' + entry.originalIndex"
        :value="String(entry.originalIndex)"
        class="jsonforms-shadcn-tab-trigger"
        v-bind="input.shadcnProps('TabsTrigger[' + entry.originalIndex + ']')"
      >
        {{ entry.category.value.label }}
      </TabsTrigger>
    </TabsList>
    <TabsContent
      v-for="entry in visibleCategoriesWithIndex"
      :key="'content-' + entry.originalIndex"
      :value="String(entry.originalIndex)"
      v-bind="input.shadcnProps('TabsContent[' + entry.originalIndex + ']')"
    >
      <DispatchRenderer
        v-bind="dispatchProps(input.layout, entry.category.value.uischema, entry.originalIndex)"
      />
    </TabsContent>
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import { computed, ref, watch } from 'vue';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useShadcnLayout(useJsonFormsCategorization(props as RendererProps<Categorization>));
const visibleCategoriesWithIndex = computed(() =>
  input.categories
    .map((category, originalIndex) => ({ category, originalIndex }))
    .filter((entry) => entry.category.value.visible),
);
const active = ref('0');

watch(
  visibleCategoriesWithIndex,
  (visibleCategories) => {
    if (
      visibleCategories.length > 0 &&
      !visibleCategories.some((entry) => String(entry.originalIndex) === active.value)
    ) {
      active.value = String(visibleCategories[0].originalIndex);
    }
  },
  { immediate: true },
);
</script>
