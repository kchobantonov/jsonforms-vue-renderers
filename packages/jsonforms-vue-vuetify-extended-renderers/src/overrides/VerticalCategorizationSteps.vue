<template>
  <VStepperVertical
    v-model="active"
    non-linear
    editable
    v-bind="vuetifyProps('v-stepper-vertical')"
    hide-actions
  >
    <VStepperVerticalItem
      v-for="({ category, key }, index) in categories"
      :key="key"
      :value="key"
      :title="category.label"
    >
      <template #icon>{{ index + 1 }}</template>
      <template #title>
        {{ category.label }}
        <ContainerValidationIndicator :element="category.uischema" :path="layout.path" />
      </template>
      <SectionValidationSummary :layout="layout" :element="category.uischema" />
      <VCard elevation="0"><DispatchRenderer v-bind="categoryProps(category.uischema)" /></VCard>
      <template v-if="appliedOptions.showNavButtons" #actions>
        <VStepperActions
          v-if="active === key"
          :disabled="disabledAction"
          :prev-text="navigationLabels.previous"
          :next-text="navigationLabels.next"
          @click:next="position++"
          @click:prev="position--"
        />
      </template>
    </VStepperVerticalItem>
  </VStepperVertical>
</template>
<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VCard, VStepperActions, VStepperVertical, VStepperVerticalItem } from 'vuetify/components';
import type { useVuetifyCategories } from './useVuetifyCategories';

const props = defineProps<{ state: ReturnType<typeof useVuetifyCategories> }>();
const {
  layout,
  active,
  vuetifyProps,
  appliedOptions,
  categories,
  categoryProps,
  navigationLabels,
  position,
  disabledAction,
} = props.state;
</script>
