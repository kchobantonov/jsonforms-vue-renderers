<template>
  <section :aria-label="name" class="jsonforms-group-regions">
    <div v-if="placement.cover" data-group-region="cover">
      <DispatchRenderer v-bind="childProps(placement.cover)" />
    </div>
    <div
      v-if="placement.header || layout.label || group.hasData.value || group.collapsible.value"
      class="jsonforms-group-heading"
      data-group-region="header"
    >
      <div class="jsonforms-group-title">
        <DispatchRenderer v-if="placement.header" v-bind="childProps(placement.header)" />
        <span v-else>{{ layout.label }}</span>
      </div>
      <div class="jsonforms-group-status">
        <SectionDataIndicator v-if="group.hasData.value" />
        <ContainerValidationIndicator :element="layout.uischema" :path="layout.path" />
        <slot
          v-if="group.collapsible.value"
          name="disclosure"
          :label="name"
          :controls="group.contentId"
          :expanded="!group.collapsed.value"
          :toggle="group.toggle"
        />
      </div>
    </div>
    <div :id="group.contentId" :hidden="group.collapsed.value">
      <div v-if="placement.body.length" data-group-region="body">
        <div
          v-for="{ element, index } in placement.body"
          :key="layout.path + '-' + index"
          :class="itemClass"
          :style="itemStyle(element, index)"
          :data-part="normalizeLayoutPart(element.options?.part)"
        >
          <DispatchRenderer v-bind="childProps(element)" />
        </div>
      </div>
      <div v-if="placement.footer" data-group-region="footer">
        <DispatchRenderer v-bind="childProps(placement.footer)" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Layout, LayoutProps, UISchemaElement } from '@jsonforms/core';
import { DispatchRenderer } from '@jsonforms/vue';
import { toRef } from 'vue';
import { useGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
import { normalizeLayoutPart, useGroupItemSizing, type useGroupState } from '../util/layoutState';
import ContainerValidationIndicator from './ContainerValidationIndicator.vue';
import SectionDataIndicator from './SectionDataIndicator.vue';

const props = defineProps<{
  layout: LayoutProps & { uischema: Layout };
  group: ReturnType<typeof useGroupState>;
  itemClass?: string;
}>();
const currentLayout = toRef(props, 'layout');
const { placement, name } = useGroupRegions(currentLayout);
const itemStyle = useGroupItemSizing(currentLayout);

function childProps(uischema: UISchemaElement) {
  const { schema, path, enabled, readonly, renderers, cells } = props.layout;
  return { schema, uischema, path, enabled, readonly, renderers, cells };
}
</script>

<style scoped>
.jsonforms-group-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}
.jsonforms-group-title {
  flex: 1 1 12rem;
  min-inline-size: 0;
  font-weight: 600;
}
.jsonforms-group-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-inline-start: auto;
}
[data-group-region='header'],
[data-group-region='body'],
[data-group-region='footer'] {
  padding: 0.75rem 1rem;
}
[data-group-region='footer'] {
  border-block-start: 1px solid color-mix(in srgb, currentColor 18%, transparent);
}
</style>
