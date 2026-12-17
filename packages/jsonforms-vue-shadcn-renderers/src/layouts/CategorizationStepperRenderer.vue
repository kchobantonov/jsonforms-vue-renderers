<template>
  <Stepper
    v-if="input.layout.value.visible"
    v-model="current"
    :linear="false"
    :orientation="input.appliedOptions.value.vertical === true ? 'vertical' : 'horizontal'"
    :class="input.styles.categorization.root"
  >
    <div class="jsonforms-shadcn-stepper-list">
      <StepperItem v-for="(entry, index) in entries" :key="entry.key" :step="index + 1">
        <StepperTrigger class="jsonforms-shadcn-step-trigger">
          <StepperTitle>
            {{ entry.category.label }}
            <ContainerValidationIndicator
              :element="entry.category.uischema"
              :path="input.layout.value.path"
            />
          </StepperTitle>
        </StepperTrigger>
      </StepperItem>
    </div>
    <SectionValidationSummary
      v-if="activeEntry"
      :key="'summary-' + activeEntry.key"
      :layout="input.layout.value"
      :element="activeEntry.category.uischema"
    />
    <DispatchRenderer
      v-if="activeEntry"
      v-bind="
        layoutChildDispatchProps(
          input.layout,
          activeEntry.category.uischema,
          activeEntry.originalIndex,
        )
      "
      :key="activeEntry.key"
    />
    <div
      v-if="input.appliedOptions.value.showNavButtons"
      class="jsonforms-shadcn-categorization-actions"
    >
      <Button type="button" variant="outline" :disabled="position <= 0" @click="position--">
        {{ navigationLabels.previous }}
      </Button>
      <Button
        type="button"
        :disabled="position < 0 || position >= entries.length - 1"
        @click="position++"
      >
        {{ navigationLabels.next }}
      </Button>
    </div>
  </Stepper>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useCategorySelection,
  layoutChildDispatchProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type Categorization } from '@jsonforms/core';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Stepper,
  StepperItem,
  StepperTitle,
  StepperTrigger,
} from '@jsonforms-vue-shadcn-ui/stepper';
import { useShadcnLayout } from '../util';

const props = defineProps(rendererProps<Categorization>());
const selection = useCategorySelection(props as RendererProps<Categorization>);
const input = useShadcnLayout(selection);
const { entries, activeEntry, position, navigationLabels } = selection;
const current = computed({
  get: () => position.value + 1,
  set: (step: number) => {
    position.value = step - 1;
  },
});
</script>
