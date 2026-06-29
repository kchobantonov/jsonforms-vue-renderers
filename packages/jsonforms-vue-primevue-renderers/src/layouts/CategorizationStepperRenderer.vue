<template>
  <div v-if="layout.visible" :class="styles.categorization.root">
    <Stepper
      v-if="appliedOptions.vertical == true"
      v-model:value="activeCategory"
      v-bind="primevueProps('Stepper')"
    >
      <StepItem
        v-for="entry in visibleCategoriesWithIndex"
        :key="`${layout.path}-${entry.originalIndex}`"
        :value="entry.originalIndex + 1"
      >
        <Step>{{ entry.category.value.label }}</Step>

        <StepPanel v-slot="{ activateCallback }">
          <Card>
            <template #content>
              <dispatch-renderer
                :schema="layout.schema"
                :uischema="entry.category.value.uischema"
                :path="layout.path"
                :enabled="layout.enabled"
                :readonly="layout.readonly"
                :renderers="layout.renderers"
                :cells="layout.cells"
              />
            </template>

            <template #footer>
              <div
                v-if="appliedOptions.showNavButtons"
                class="jsonforms-primevue-stepper-nav jsonforms-primevue-stepper-nav-vertical"
              >
                <Button
                  v-if="!isFirstVisible(entry.originalIndex)"
                  label="Back"
                  severity="secondary"
                  icon="pi pi-arrow-left"
                  @click="activateCallback(prevStepValue(entry.originalIndex))"
                />
                <Button
                  v-if="!isLastVisible(entry.originalIndex)"
                  label="Next"
                  icon="pi pi-arrow-right"
                  iconPos="right"
                  @click="activateCallback(nextStepValue(entry.originalIndex))"
                />
              </div>
            </template>
          </Card>
        </StepPanel>
      </StepItem>
    </Stepper>
    <Stepper v-else v-model:value="activeCategory" v-bind="primevueProps('Stepper')">
      <StepList>
        <StepItem
          v-for="entry in visibleCategoriesWithIndex"
          :key="`${layout.path}-${entry.originalIndex}`"
          :value="entry.originalIndex + 1"
        >
          <Step>{{ entry.category.value.label }}</Step>
        </StepItem>
      </StepList>

      <StepPanels>
        <StepPanel
          v-for="entry in visibleCategoriesWithIndex"
          :key="`${layout.path}-${entry.originalIndex}`"
          :value="entry.originalIndex + 1"
          v-slot="{ activateCallback }"
        >
          <Card>
            <template #content>
              <dispatch-renderer
                :schema="layout.schema"
                :uischema="entry.category.value.uischema"
                :path="layout.path"
                :enabled="layout.enabled"
                :readonly="layout.readonly"
                :renderers="layout.renderers"
                :cells="layout.cells"
              />
            </template>
            <template #footer>
              <div
                v-if="appliedOptions.showNavButtons"
                class="jsonforms-primevue-stepper-nav jsonforms-primevue-stepper-nav-horizontal"
              >
                <Button
                  v-if="!isFirstVisible(entry.originalIndex)"
                  label="Back"
                  severity="secondary"
                  icon="pi pi-arrow-left"
                  @click="activateCallback(prevStepValue(entry.originalIndex))"
                />
                <Button
                  v-if="!isLastVisible(entry.originalIndex)"
                  label="Next"
                  icon="pi pi-arrow-right"
                  iconPos="right"
                  @click="activateCallback(nextStepValue(entry.originalIndex))"
                />
              </div>
            </template>
          </Card>
        </StepPanel>
      </StepPanels>
    </Stepper>
  </div>
</template>

<script lang="ts">
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsCategorization,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, defineComponent, ref, watch } from 'vue';
import Stepper from 'primevue/stepper';
import StepList from 'primevue/steplist';
import StepPanels from 'primevue/steppanels';
import StepItem from 'primevue/stepitem';
import Step from 'primevue/step';
import StepPanel from 'primevue/steppanel';
import Card from 'primevue/card';
import Button from 'primevue/button';
import { usePrimeVueLayout } from '../util';

const layoutRenderer = defineComponent({
  name: 'categorization-stepper-renderer',
  components: {
    DispatchRenderer,
    Stepper,
    StepList,
    StepPanels,
    StepItem,
    Step,
    StepPanel,
    Card,
    Button,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    const activeCategory = ref(1);
    const layout = usePrimeVueLayout(useJsonFormsCategorization(props));

    // Stable original index per category so step values are tied to category
    // identity (step value = originalIndex + 1), not to position in the
    // filtered list which shifts when rules show/hide categories.
    const visibleCategoriesWithIndex = computed(() =>
      layout.categories
        .map((category, originalIndex) => ({ category, originalIndex }))
        .filter((e) => e.category.value.visible),
    );

    // When the active step becomes hidden, fall back to the first visible step.
    watch(
      visibleCategoriesWithIndex,
      (visibleCategories) => {
        if (
          visibleCategories.length > 0 &&
          !visibleCategories.some(
            (entry) => entry.originalIndex + 1 === activeCategory.value,
          )
        ) {
          activeCategory.value = visibleCategories[0].originalIndex + 1;
        }
      },
      { immediate: true },
    );

    return {
      ...layout,
      visibleCategoriesWithIndex,
      activeCategory,
    };
  },
  methods: {
    visiblePosition(originalIndex: number): number {
      return this.visibleCategoriesWithIndex.findIndex(
        (e) => e.originalIndex === originalIndex,
      );
    },
    isFirstVisible(originalIndex: number): boolean {
      return this.visiblePosition(originalIndex) <= 0;
    },
    isLastVisible(originalIndex: number): boolean {
      const pos = this.visiblePosition(originalIndex);
      return pos === -1 || pos >= this.visibleCategoriesWithIndex.length - 1;
    },
    prevStepValue(originalIndex: number): number {
      const pos = this.visiblePosition(originalIndex);
      const prev = this.visibleCategoriesWithIndex[pos - 1];
      return prev ? prev.originalIndex + 1 : originalIndex + 1;
    },
    nextStepValue(originalIndex: number): number {
      const pos = this.visiblePosition(originalIndex);
      const next = this.visibleCategoriesWithIndex[pos + 1];
      return next ? next.originalIndex + 1 : originalIndex + 1;
    },
  },
});

export default layoutRenderer;
</script>

<style scoped>
.jsonforms-primevue-stepper-nav {
  display: flex;
}

.jsonforms-primevue-stepper-nav-horizontal {
  justify-content: space-between;
  margin-top: 1rem;
}

.jsonforms-primevue-stepper-nav-vertical {
  gap: 0.5rem;
  padding-block: 1.5rem;
}
</style>
