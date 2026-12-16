<template>
  <component
    :is="layoutComponent ?? 'div'"
    v-if="layout.visible && items.length"
    v-bind="layoutProps"
    :style="sizing.style"
    class="jsonforms-portable-layout"
  >
    <component
      :is="itemComponent ?? 'div'"
      v-for="item in items"
      :key="layout.path + '-' + item.index"
      :style="item.style"
      :data-part="item.part"
      class="jsonforms-portable-layout-item"
      :class="[itemClass, { 'jsonforms-portable-horizontal-item': direction === 'row' }]"
    >
      <DispatchRenderer
        :schema="layout.schema"
        :uischema="item.element"
        :path="layout.path"
        :enabled="layout.enabled"
        :readonly="layout.readonly"
        :renderers="layout.renderers"
        :cells="layout.cells"
      />
    </component>
  </component>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed, type Component, type PropType } from 'vue';
import { useLayoutSlots } from '../util/layoutState';
import {
  resolveLayoutItem,
  resolveLayoutSizing,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps({
  ...rendererProps<Layout>(),
  itemClass: String,
  layoutComponent: Object as PropType<Component>,
  layoutProps: Object as PropType<Record<string, unknown>>,
  itemComponent: Object as PropType<Component>,
});
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const slots = useLayoutSlots(layout);
const direction = computed(() =>
  layout.value.uischema.type === 'HorizontalLayout' ? 'row' : 'column',
);
const sizing = computed(() =>
  resolveLayoutSizing(layout.value.uischema.options, layout.value.config, direction.value),
);
const items = computed(() =>
  slots.value.map((slot) => ({
    ...slot,
    ...resolveLayoutItem(slot.element, slot.index, sizing.value),
  })),
);
watchUIDiagnostics(
  () =>
    layout.value.visible
      ? [...sizing.value.diagnostics, ...items.value.flatMap((item) => item.diagnostics)]
      : [],
  (diagnostic) => diagnostic.message,
);
</script>

<style>
.jsonforms-portable-layout-item:has(> .jsonforms-portable-layout) {
  display: flex;
  flex-direction: column;
}

.jsonforms-portable-layout-item > .jsonforms-portable-layout {
  flex: 1 1 auto;
}

.jsonforms-portable-layout-item > .jsonforms-spacer {
  height: 0;
}

.jsonforms-portable-layout-item:has(> .jsonforms-spacer) {
  min-height: 0;
}

.jsonforms-portable-horizontal-item:has(> .jsonforms-separator[aria-orientation='vertical']) {
  align-self: stretch;
}
</style>
