<template>
  <div
    v-if="layout.visible && (layout.uischema as Layout).elements.length > 0"
    :class="`${styles.verticalLayout.root}`"
    :style="rootStyle"
  >
    <div
      v-for="(element, index) in (layout.uischema as Layout).elements"
      :key="`${layout.path}-${index}`"
      :class="styles.verticalLayout.item"
      :style="itemStyle"
    >
      <dispatch-renderer
        :schema="layout.schema"
        :uischema="element"
        :path="layout.path"
        :enabled="layout.enabled"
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
    return usePrimeVueLayout(useJsonFormsLayout(props));
  },
  computed: {
    rootStyle(): Record<string, string> {
      return {
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        width: '100%',
      };
    },
    itemStyle(): Record<string, string> {
      return {
        minWidth: '0',
        width: '100%',
      };
    },
  },
});

export default layoutRenderer;
</script>
