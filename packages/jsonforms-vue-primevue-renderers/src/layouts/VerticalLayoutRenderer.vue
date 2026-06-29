<template>
  <div
    v-if="layout.visible && (layout.uischema as Layout).elements.length > 0"
    :class="[styles.verticalLayout.root, 'grid']"
  >
    <div
      v-for="(element, index) in (layout.uischema as Layout).elements"
      :key="`${layout.path}-${index}`"
      :class="[styles.verticalLayout.item, 'col-12']"
    >
      <dispatch-renderer
        :schema="layout.schema"
        :uischema="element"
        :path="layout.path"
        :enabled="layout.enabled"
        :readonly="layout.readonly"
        :renderers="layout.renderers"
        :cells="layout.cells"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { type Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import { usePrimeVueLayout } from '../util';

const layoutRenderer = defineComponent({
  name: 'vertical-layout-renderer',
  components: {
    DispatchRenderer,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    // Each element is a full-width PrimeFlex column, so they stack vertically
    // with consistent gutters (mirrors Vuetify's v-row + v-col cols=12).
    return usePrimeVueLayout(useJsonFormsLayout(props));
  },
});

export default layoutRenderer;
</script>
