<template>
  <p v-if="message && !layout.label" class="jsonforms-container-own-errors" data-object-validation>
    {{ message }}
  </p>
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
  <component :is="additional" />
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { LayoutProps, UISchemaElement } from '@jsonforms/core';
import type { Component, CSSProperties } from 'vue';
import { useObjectGroup } from '../util/objectValidation';
import { normalizeLayoutPart } from '../util/layoutState';

const props = defineProps<{
  layout: LayoutProps;
  items: readonly { element: UISchemaElement; index: number }[];
  itemStyle: (element: UISchemaElement, index: number) => CSSProperties;
  itemComponent?: Component;
  itemClass?: string;
  itemProps?: (index: number) => Record<string, unknown> | undefined;
}>();
const { message, additional } = useObjectGroup(() => props.layout);
</script>
