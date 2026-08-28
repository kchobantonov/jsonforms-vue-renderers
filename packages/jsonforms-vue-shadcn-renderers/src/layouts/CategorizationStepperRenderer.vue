<template>
  <Stepper
    v-if="input.layout.value.visible"
    v-model="current"
    :class="input.styles.categorization.root"
  >
    <div class="jsonforms-shadcn-stepper-list">
      <StepperItem
        v-for="entry in visibleCategoriesWithIndex"
        :key="'step-' + entry.originalIndex"
        :step="entry.originalIndex + 1"
      >
        <StepperTrigger class="jsonforms-shadcn-step-trigger">
          <StepperTitle>{{ entry.category.value.label }}</StepperTitle>
        </StepperTrigger>
      </StepperItem>
    </div>
    <DispatchRenderer
      v-if="activeEntry"
      v-bind="
        dispatchProps(input.layout, activeEntry.category.value.uischema, activeEntry.originalIndex)
      "
    />
    <div
      v-if="input.appliedOptions.value.showNavButtons"
      class="jsonforms-shadcn-categorization-actions"
    >
      <Button
        type="button"
        variant="outline"
        :disabled="isFirstVisible"
        @click="selectRelativeCategory(-1)"
      >
        Previous
      </Button>
      <Button type="button" :disabled="isLastVisible" @click="selectRelativeCategory(1)">
        Next
      </Button>
    </div>
  </Stepper>
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCategorization,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, ref, watch } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Stepper,
  StepperItem,
  StepperTitle,
  StepperTrigger,
} from '@jsonforms-vue-shadcn-ui/stepper';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useShadcnLayout(useJsonFormsCategorization(props as RendererProps<Categorization>));
const current = ref(1);
const visibleCategoriesWithIndex = computed(() =>
  input.categories
    .map((category, originalIndex) => ({ category, originalIndex }))
    .filter((entry) => entry.category.value.visible),
);
const activeEntry = computed(() =>
  visibleCategoriesWithIndex.value.find((entry) => entry.originalIndex + 1 === current.value),
);
const activePosition = computed(() =>
  visibleCategoriesWithIndex.value.findIndex((entry) => entry.originalIndex + 1 === current.value),
);
const isFirstVisible = computed(() => activePosition.value <= 0);
const isLastVisible = computed(
  () =>
    activePosition.value === -1 ||
    activePosition.value >= visibleCategoriesWithIndex.value.length - 1,
);

const selectRelativeCategory = (offset: number) => {
  const entry = visibleCategoriesWithIndex.value[activePosition.value + offset];
  if (entry) {
    current.value = entry.originalIndex + 1;
  }
};

watch(
  visibleCategoriesWithIndex,
  (visibleCategories) => {
    if (
      visibleCategories.length > 0 &&
      !visibleCategories.some((entry) => entry.originalIndex + 1 === current.value)
    ) {
      current.value = visibleCategories[0].originalIndex + 1;
    }
  },
  { immediate: true },
);
</script>
