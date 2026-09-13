<template>
  <HorizontalColumnsRenderer v-if="useColumns" v-bind="$props" />
  <Row
    v-else-if="input.layout.value.visible && elements.length > 0"
    :gutter="input.appliedOptions.value.gutter ?? [16, 0]"
    :class="input.styles.horizontalLayout.root"
    v-bind="input.antdvProps('Row')"
  >
    <Col
      v-for="(element, index) in elements"
      :key="input.layout.value.path + '-' + index"
      :span="colSpan(index)"
      :xs="input.appliedOptions.value.breakHorizontal ? 24 : undefined"
      :class="input.styles.horizontalLayout.item"
      v-bind="input.antdvProps('Col[' + index + ']')"
    >
      <DispatchRenderer v-bind="dispatchProps(input.layout, element, index)" />
    </Col>
  </Row>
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
import { Col, Row } from 'ant-design-vue';
import { computed } from 'vue';
import { useAntdvLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Layout>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const elements = computed(() => (input.layout.value.uischema as Layout).elements ?? []);
const colSpan = (index: number) => {
  const override =
    input.antdvProps('Col[' + index + ']')?.span ??
    (input.appliedOptions.value.cols as number[] | undefined)?.[index];
  return typeof override === 'number'
    ? Math.min(24, Math.max(1, Math.floor(override)))
    : Math.floor(24 / Math.max(1, elements.value.length));
};
const useColumns = computed(
  () =>
    elements.value.some((element) => element.options?.columns !== undefined) ||
    (!input.appliedOptions.value.breakHorizontal &&
      !input.appliedOptions.value.cols &&
      !Object.keys(input.appliedOptions.value.antdv ?? {}).some((key) => key.startsWith('Col'))),
);
</script>
