<template>
  <Accordion
    v-if="input.layout.value.visible && entries.length"
    :class="input.styles.categorization.root"
    v-bind="input.shadcnProps('Accordion')"
    type="single"
    collapsible
    :unmount-on-hide="false"
    :model-value="activeKey ?? ''"
    @update:model-value="select(typeof $event === 'string' ? $event : undefined)"
  >
    <AccordionItem v-for="entry in entries" :key="entry.key" :value="entry.key">
      <AccordionTrigger>
        <span>{{ entry.category.label }}</span>
        <ContainerValidationIndicator
          :element="entry.category.uischema"
          :path="input.layout.value.path"
        />
      </AccordionTrigger>
      <AccordionContent>
        <SectionValidationSummary :layout="input.layout.value" :element="entry.category.uischema" />
        <DispatchRenderer
          v-bind="
            layoutChildDispatchProps(input.layout, entry.category.uischema, entry.originalIndex)
          "
          :key="entry.key"
        />
      </AccordionContent>
    </AccordionItem>
  </Accordion>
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
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@jsonforms-vue-shadcn-ui/accordion';
import { useShadcnLayout } from '../util';

const props = defineProps(rendererProps<Layout>());
const selection = useCategorySelection(props, true);
const input = useShadcnLayout(selection);
const { entries, activeKey, select } = selection;
</script>
