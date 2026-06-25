<template>
  <div v-if="layout.visible" :class="styles.categorization.root">
    <Stepper
      v-if="appliedOptions.vertical == true"
      v-model:value="activeCategory"
      v-bind="primevueProps('Stepper')"
    >
      <StepItem
        v-for="(element, index) in visibleCategories"
        :key="`${layout.path}-${visibleCategories.length}-${index}`"
        :value="index + 1"
      >
        <Step>{{ visibleCategoryLabels[index] }}</Step>

        <StepPanel v-slot="{ activateCallback }">
          <Card>
            <template #content>
              <dispatch-renderer
                :schema="layout.schema"
                :uischema="element.value.uischema"
                :path="layout.path"
                :enabled="layout.enabled"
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
                  v-if="activeCategory > 1"
                  label="Back"
                  severity="secondary"
                  icon="pi pi-arrow-left"
                  @click="activateCallback(activeCategory - 1)"
                />
                <Button
                  v-if="activeCategory < visibleCategories.length"
                  label="Next"
                  icon="pi pi-arrow-right"
                  iconPos="right"
                  @click="activateCallback(activeCategory + 1)"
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
          v-for="(element, index) in visibleCategories"
          :key="`${layout.path}-${visibleCategories.length}-${index}`"
          :value="index + 1"
        >
          <Step>{{ visibleCategoryLabels[index] }}</Step>
        </StepItem>
      </StepList>

      <StepPanels>
        <StepPanel
          v-for="(element, index) in visibleCategories"
          :key="`${layout.path}-${visibleCategories.length}-${index}`"
          :value="index + 1"
          v-slot="{ activateCallback }"
        >
          <Card>
            <template #content>
              <dispatch-renderer
                :schema="layout.schema"
                :uischema="element.value.uischema"
                :path="layout.path"
                :enabled="layout.enabled"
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
                  v-if="activeCategory > 1"
                  label="Back"
                  severity="secondary"
                  icon="pi pi-arrow-left"
                  @click="activateCallback(activeCategory - 1)"
                />
                <Button
                  v-if="activeCategory < visibleCategories.length"
                  label="Next"
                  icon="pi pi-arrow-right"
                  iconPos="right"
                  @click="activateCallback(activeCategory + 1)"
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
import { defineComponent, ref } from 'vue';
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

    return {
      ...usePrimeVueLayout(useJsonFormsCategorization(props)),
      activeCategory,
    };
  },
  computed: {
    visibleCategories() {
      return this.categories.filter((category) => category.value.visible);
    },
    visibleCategoryLabels(): string[] {
      return this.visibleCategories.map((element) => {
        return element.value.label;
      });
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
