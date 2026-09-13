<template>
  <VExpansionPanels
    v-if="layout.visible && group.collapsible.value"
    :model-value="group.collapsed.value ? [] : ['group']"
    multiple
    @update:model-value="group.toggle()"
  >
    <VExpansionPanel value="group" :title="layout.label || 'Group'">
      <VExpansionPanelTitle
        >{{ layout.label || 'Group' }}
        <span v-if="group.hasData.value" role="img" aria-label="Contains data" data-group-indicator
          >●</span
        ></VExpansionPanelTitle
      >
      <VExpansionPanelText eager><GroupContent :layout="layout" /></VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
  <div v-else-if="layout.visible">
    <div v-if="group.hasData.value" style="text-align: end">
      <span v-if="group.hasData.value" role="img" aria-label="Contains data" data-group-indicator
        >●</span
      >
    </div>
    <BaseGroupRenderer v-bind="$props" />
  </div>
</template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { GroupRenderer as BaseGroupRenderer, useVuetifyLayout } from '@jsonforms/vue-vuetify';
import {
  VExpansionPanels,
  VExpansionPanel,
  VExpansionPanelTitle,
  VExpansionPanelText,
} from 'vuetify/components';
import { defineComponent, h } from 'vue';
import { useGroupState } from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions } = useVuetifyLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const group = useGroupState(layout, appliedOptions);
const GroupContent = defineComponent({
  props: ['layout'],
  setup: (props) => () =>
    h(
      'div',
      props.layout.uischema.elements.map((element: any, index: number) =>
        h(DispatchRenderer, {
          key: props.layout.path + '-' + index,
          schema: props.layout.schema,
          uischema: element,
          path: props.layout.path,
          enabled: props.layout.enabled,
          renderers: props.layout.renderers,
          cells: props.layout.cells,
        }),
      ),
    ),
});
</script>
