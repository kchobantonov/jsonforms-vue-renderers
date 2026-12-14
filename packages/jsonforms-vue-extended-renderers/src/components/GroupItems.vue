<template>
  <component
    :is="itemComponent ?? 'div'"
    v-for="{ element, index } in items"
    :key="layout.path + '-' + index"
    :class="itemClass"
    v-bind="itemProps?.(index)"
    :style="itemStyle(element, index)"
    :data-part="normalizeLayoutPart(element.options?.part)"
  >
    <DispatchRenderer
      :schema="layout.schema"
      :uischema="element"
      :path="layout.path"
      :enabled="layout.enabled"
      :readonly="layout.readonly"
      :renderers="layout.renderers"
      :cells="layout.cells"
    />
  </component>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { LayoutProps, UISchemaElement } from '@jsonforms/core';
import type { Component, CSSProperties } from 'vue';
import { normalizeLayoutPart } from '../util/layoutState';

defineProps<{
  layout: LayoutProps;
  items: readonly { element: UISchemaElement; index: number }[];
  itemStyle: (element: UISchemaElement, index: number) => CSSProperties;
  itemComponent?: Component;
  itemClass?: string;
  itemProps?: (index: number) => Record<string, unknown> | undefined;
}>();
</script>
