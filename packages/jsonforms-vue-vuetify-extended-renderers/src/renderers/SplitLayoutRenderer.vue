<template>
  <SharedSplitLayoutRenderer v-if="layout.uischema.type !== 'SplitLayout'" v-bind="$props" />
  <v-splitpanes
    v-else-if="layout.visible && slots.length > 0"
    :horizontal="!appliedOptions.horizontal"
    :style="{
      height: splitCssSize(appliedOptions.height),
      minHeight: splitCssSize(appliedOptions.minHeight),
    }"
    v-bind="vuetifyProps('v-splitpanes')"
  >
    <v-pane
      v-for="{ element, index, part } in slots"
      :key="`${layout.path}-${index}`"
      v-bind="vuetifyProps(`v-pane[${index}]`)"
      :data-part="part"
    >
      <v-sheet v-bind="vuetifyProps(`v-sheet[${index}]`)">
        <dispatch-renderer
          :schema="layout.schema"
          :uischema="element"
          :path="layout.path"
          :enabled="layout.enabled"
          :readonly="layout.readonly"
          :renderers="layout.renderers"
          :cells="layout.cells"
        />
      </v-sheet>
    </v-pane>
  </v-splitpanes>
</template>

<script lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { defineComponent } from 'vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  SharedSplitLayoutRenderer,
  splitCssSize,
  useLayoutSlots,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VSheet } from 'vuetify/components';
import VPane from '../components/VPane.vue';
import VSplitpanes from '../components/VSplitpanes.vue';

const splitLayoutRenderer = defineComponent({
  name: 'split-layout-renderer',
  components: {
    SharedSplitLayoutRenderer,
    DispatchRenderer,
    VSplitpanes,
    VPane,
    VSheet,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    const binding = useVuetifyLayout(useJsonFormsLayout(props));
    return {
      splitCssSize,
      slots: useLayoutSlots(binding.layout),
      ...binding,
    };
  },
});

export default splitLayoutRenderer;
</script>
