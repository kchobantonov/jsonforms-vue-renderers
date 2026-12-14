<template>
  <PortableLayout
    :layout-component="FieldGroup"
    :item-component="Field"
    v-if="usePortableLayout"
    v-bind="$props"
  />
  <div
    v-else-if="input.layout.value.visible && slots.length > 0"
    :class="[
      input.styles.horizontalLayout.root,
      { 'jsonforms-shadcn-horizontal-layout-break': input.appliedOptions.value.breakHorizontal },
    ]"
    v-bind="input.shadcnProps('HorizontalLayout')"
  >
    <div
      v-for="{ element, index, part } in slots"
      :key="input.layout.value.path + '-' + index"
      :class="input.styles.horizontalLayout.item"
      :data-part="part"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { FieldGroup, Field } from '@jsonforms-vue-shadcn-ui/field';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  PortableLayout,
  useLayoutSlots,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasPortableLayoutOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useShadcnLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const slots = useLayoutSlots(input.layout);
const usePortableLayout = computed(
  () =>
    hasPortableLayoutOptions(input.layout.value.uischema, input.layout.value.config) ||
    (!input.appliedOptions.value.breakHorizontal && !input.appliedOptions.value.cols),
);
</script>
