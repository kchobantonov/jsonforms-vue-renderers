<template>
  <Tabs
    v-if="input.layout.value.visible"
    :model-value="activeKey ?? ''"
    :orientation="input.appliedOptions.value.vertical === true ? 'vertical' : 'horizontal'"
    :class="input.styles.categorization.root"
    v-bind="input.shadcnProps('TabsRoot')"
    @update:model-value="select(String($event))"
  >
    <TabsList class="jsonforms-shadcn-tabs-list" v-bind="input.shadcnProps('TabsList')">
      <TabsTrigger
        v-for="entry in entries"
        :key="'tab-' + entry.key"
        :value="entry.key"
        class="jsonforms-shadcn-tab-trigger"
        v-bind="input.shadcnProps('TabsTrigger[' + entry.originalIndex + ']')"
      >
        {{ entry.category.label }}
        <ContainerValidationIndicator
          :element="entry.category.uischema"
          :path="input.layout.value.path"
        />
      </TabsTrigger>
    </TabsList>
    <TabsContent
      v-for="entry in entries"
      :key="'content-' + entry.key"
      :value="entry.key"
      class="jsonforms-shadcn-category-content"
      v-bind="input.shadcnProps('TabsContent[' + entry.originalIndex + ']')"
    >
      <SectionValidationSummary :layout="input.layout.value" :element="entry.category.uischema" />
      <DispatchRenderer
        v-bind="
          layoutChildDispatchProps(input.layout, entry.category.uischema, entry.originalIndex)
        "
        :key="entry.key"
      />
    </TabsContent>
  </Tabs>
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@jsonforms-vue-shadcn-ui/tabs';
import { useShadcnLayout } from '../util';

const props = defineProps(rendererProps<Categorization>());
const selection = useCategorySelection(props as RendererProps<Categorization>);
const input = useShadcnLayout(selection);
const { entries, activeKey, select } = selection;
</script>
