<template>
  <PortableLayout
    :layout-component="Row"
    :item-component="Col"
    v-if="usePortableLayout"
    v-bind="$props"
  />
  <Row
    v-else-if="input.layout.value.visible && slots.length > 0"
    :gutter="input.appliedOptions.value.gutter ?? [16, 0]"
    :class="input.styles.horizontalLayout.root"
    v-bind="input.antdvProps('Row')"
  >
    <Col
      v-for="{ element, index, part } in slots"
      :key="input.layout.value.path + '-' + index"
      :span="colSpan(index)"
      :xs="input.appliedOptions.value.breakHorizontal ? 24 : undefined"
      :class="input.styles.horizontalLayout.item"
      v-bind="input.antdvProps('Col[' + index + ']')"
      :data-part="part"
    >
      <DispatchRenderer v-bind="layoutChildDispatchProps(input.layout, element, index)" />
    </Col>
  </Row>
</template>

<script setup lang="ts">
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  PortableLayout,
  useLayoutSlots,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  hasPortableLayoutOptions,
  layoutChildDispatchProps,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { Col, Row } from 'ant-design-vue';
import { computed } from 'vue';
import { useAntdvLayout } from '../util';

const props = defineProps(rendererProps<Layout>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Layout>));
const slots = useLayoutSlots(input.layout);
const colSpan = (index: number) => {
  const override = (input.appliedOptions.value.cols as number[] | undefined)?.[index];
  // Explicit native Col props take precedence over the legacy column sizes.
  return typeof override === 'number' && Number.isFinite(override)
    ? Math.min(24, Math.max(1, Math.floor(override)))
    : Math.floor(24 / slots.value.length);
};
const hasNativeColumnOptions = computed(() =>
  Object.keys(input.appliedOptions.value.antdv ?? {}).some((key) => key.startsWith('Col')),
);
const usePortableLayout = computed(
  () =>
    hasPortableLayoutOptions(input.layout.value.uischema, input.layout.value.config) ||
    (!input.appliedOptions.value.breakHorizontal &&
      !input.appliedOptions.value.cols &&
      !hasNativeColumnOptions.value),
);
</script>
