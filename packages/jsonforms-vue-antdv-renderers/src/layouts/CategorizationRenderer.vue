<template>
  <Tabs
    v-if="input.layout.value.visible"
    :class="input.styles.categorization.root"
    :active-key="activeKey"
    :items="items"
    v-bind="input.antdvProps('Tabs')"
    @update:active-key="activeKey = String($event)"
  />
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { Tabs } from 'ant-design-vue';
import { computed, h, ref } from 'vue';
import { useAntdvLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Categorization>));
const activeKey = ref('0');
const categories = computed(() => (input.layout.value.uischema as Categorization).elements ?? []);
const items = computed(() =>
  categories.value.map((element, index) => ({
    key: String(index),
    label: element.label,
    children: h(DispatchRenderer, dispatchProps(input.layout, element, index)),
  })),
);
</script>
