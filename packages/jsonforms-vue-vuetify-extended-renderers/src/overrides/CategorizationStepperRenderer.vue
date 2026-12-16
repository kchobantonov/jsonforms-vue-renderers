<template>
  <div v-if="layout.visible" :class="styles.categorization.root">
    <VerticalCategorizationSteps v-if="vertical" :state="state" />
    <VStepper v-else v-model="active" non-linear v-bind="vuetifyProps('v-stepper')">
      <template #default>
        <CategorizationStepHeaders :state="state" />
        <VStepperWindow>
          <VStepperWindowItem v-for="{ category, key } in categories" :key="key" :value="key">
            <SectionValidationSummary :layout="layout" :element="category.uischema" />
            <VCard elevation="0"
              ><DispatchRenderer v-bind="categoryProps(category.uischema)"
            /></VCard>
          </VStepperWindowItem>
        </VStepperWindow>
        <VStepperActions
          v-if="appliedOptions.showNavButtons"
          :disabled="disabledAction"
          :prev-text="navigationLabels.previous"
          :next-text="navigationLabels.next"
          @click:next="position++"
          @click:prev="position--"
        />
      </template>
    </VStepper>
  </div>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import { ExtendedDispatchRenderer as DispatchRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import {
  VCard,
  VStepper,
  VStepperActions,
  VStepperWindow,
  VStepperWindowItem,
} from 'vuetify/components';
import CategorizationStepHeaders from './CategorizationStepHeaders.vue';
import VerticalCategorizationSteps from './VerticalCategorizationSteps.vue';
import { useVuetifyCategories } from './useVuetifyCategories';

const props = defineProps(rendererProps<Layout>());
const state = useVuetifyCategories(props);
const {
  layout,
  styles,
  vuetifyProps,
  appliedOptions,
  categories,
  active,
  vertical,
  categoryProps,
  navigationLabels,
  position,
  disabledAction,
} = state;
</script>
