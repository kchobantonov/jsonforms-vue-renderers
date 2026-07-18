<template>
  <div v-if="input.layout.value.visible" :class="input.styles.categorization.root">
    <Steps
      :current="current"
      :items="
        visibleCategoriesWithIndex.map((entry) => ({
          title: entry.category.value.label,
        }))
      "
      v-bind="input.antdvProps('Steps')"
      @change="current = $event"
    />
    <div class="jsonforms-antdv-categorization-step">
      <DispatchRenderer
        v-if="activeEntry"
        v-bind="
          dispatchProps(
            input.layout,
            activeEntry.category.value.uischema,
            activeEntry.originalIndex,
          )
        "
      />
    </div>
    <div
      v-if="input.appliedOptions.value.showNavButtons"
      class="jsonforms-antdv-categorization-actions"
    >
      <Button :disabled="current === 0" @click="current = Math.max(0, current - 1)">
        Previous
      </Button>
      <Button
        type="primary"
        :disabled="current >= visibleCategoriesWithIndex.length - 1"
        @click="current = Math.min(visibleCategoriesWithIndex.length - 1, current + 1)"
      >
        Next
      </Button>
    </div>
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
import { Button, Steps } from 'ant-design-vue';
import { computed, ref, watch } from 'vue';
import { useAntdvLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useAntdvLayout(useJsonFormsCategorization(props as RendererProps<Categorization>));
const activeCategory = ref(0);
const visibleCategoriesWithIndex = computed(() =>
  input.categories
    .map((category, originalIndex) => ({ category, originalIndex }))
    .filter((entry) => entry.category.value.visible),
);
const activeEntry = computed(() =>
  visibleCategoriesWithIndex.value.find((entry) => entry.originalIndex === activeCategory.value),
);
const current = computed({
  get: () => {
    const position = visibleCategoriesWithIndex.value.findIndex(
      (entry) => entry.originalIndex === activeCategory.value,
    );
    return Math.max(0, position);
  },
  set: (position: number) => {
    const entry = visibleCategoriesWithIndex.value[position];
    if (entry) {
      activeCategory.value = entry.originalIndex;
    }
  },
});

watch(
  visibleCategoriesWithIndex,
  (visibleCategories) => {
    if (
      visibleCategories.length > 0 &&
      !visibleCategories.some((entry) => entry.originalIndex === activeCategory.value)
    ) {
      activeCategory.value = visibleCategories[0].originalIndex;
    }
  },
  { immediate: true },
);
</script>
