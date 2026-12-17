<template>
  <section :aria-label="name" class="jsonforms-group-regions">
    <div v-if="placement.cover" data-group-region="cover">
      <DispatchRenderer v-bind="childProps(placement.cover)" />
    </div>
    <div v-if="showHeading" class="jsonforms-group-heading" data-group-region="header">
      <div class="jsonforms-group-title">
        <DispatchRenderer v-if="placement.header" v-bind="childProps(placement.header)" />
        <span v-else>{{ layout.label }}</span>
      </div>
      <div class="jsonforms-group-status">
        <GroupIndicators :layout="layout" :has-data="group.hasData.value" />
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
    <component v-if="showHeading" :is="validationSummary" :layout="layout" />
    <div :id="group.contentId" :hidden="group.collapsed.value">
      <div v-if="placement.body.length || group.ownsObject.value" data-group-region="body">
        <GroupItems
          :layout="layout"
          :items="placement.body"
          :item-style="itemStyle"
          :item-class="itemClass"
        />
      </div>
      <div v-if="placement.footer" data-group-region="footer">
        <DispatchRenderer v-bind="childProps(placement.footer)" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { Layout, LayoutProps, UISchemaElement } from '@jsonforms/core';
import { computed, toRef, type Component } from 'vue';
import { useGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
import { useGroupItemSizing, type useGroupState } from '../util/layoutState';
import GroupIndicators from './GroupIndicators.vue';
import GroupItems from './GroupItems.vue';

const props = defineProps<{
  layout: LayoutProps & { uischema: Layout };
  group: ReturnType<typeof useGroupState>;
  itemClass?: string;
  validationSummary?: Component;
}>();
const currentLayout = toRef(props, 'layout');
const { placement, name } = useGroupRegions(currentLayout);
const itemStyle = useGroupItemSizing(currentLayout);
const showHeading = computed(
  () =>
    !!placement.value.header ||
    !!props.layout.label ||
    props.group.hasData.value ||
    props.group.collapsible.value,
);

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
