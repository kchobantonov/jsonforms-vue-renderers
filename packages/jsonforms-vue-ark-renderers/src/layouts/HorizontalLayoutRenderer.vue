<template>
  <div
    v-if="input.layout.value.visible && elements.length > 0"
    :class="[
      input.styles.horizontalLayout.root,
      { 'jsonforms-ark-horizontal-layout-break': input.appliedOptions.value.breakHorizontal },
    ]"
    v-bind="input.arkProps('HorizontalLayout')"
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
import { type Layout } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { useArkLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useArkLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
</script>
