<template>
  <HorizontalColumnsRenderer v-if="useColumns" v-bind="$props" />
  <div
    v-else-if="input.layout.value.visible && elements.length > 0"
    :class="[
      input.styles.horizontalLayout.root,
      { 'jsonforms-shadcn-horizontal-layout-break': input.appliedOptions.value.breakHorizontal },
    ]"
    v-bind="input.shadcnProps('HorizontalLayout')"
  >
    <div
      v-for="(element, index) in elements"
      :key="input.layout.value.path + '-' + index"
      :class="input.styles.horizontalLayout.item"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { HorizontalColumnsRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useShadcnLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
const useColumns = computed(
  () =>
    elements.value.some((element) => element.options?.columns !== undefined) ||
    (!input.appliedOptions.value.breakHorizontal && !input.appliedOptions.value.cols),
);
</script>
