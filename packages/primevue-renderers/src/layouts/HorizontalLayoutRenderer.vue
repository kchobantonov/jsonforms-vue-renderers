<template>
  <div
    v-if="layout.visible && (layout.uischema as Layout).elements.length > 0"
    :class="`${styles.horizontalLayout.root}`"
    :style="rootStyle"
  >
    <div
      v-for="(element, index) in (layout.uischema as Layout).elements"
      :key="`${layout.path}-${index}`"
      :class="styles.horizontalLayout.item"
      :style="itemStyle(cols[index])"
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
  name: 'horizontal-layout-renderer',
  components: { DispatchRenderer },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    return {
      ...usePrimeVueLayout(useJsonFormsLayout(props)),
    };
  },
  computed: {
    collapse(): boolean {
      const bp = this.appliedOptions.breakHorizontal;
      if (bp === 'xs') return window.innerWidth < 640;
      if (bp === 'sm') return window.innerWidth < 768;
      if (bp === 'md') return window.innerWidth < 1024;
      if (bp === 'lg') return window.innerWidth < 1280;
      if (bp === 'xl') return window.innerWidth < 1536;
      return false;
    },
    cols(): (number | false)[] {
      return this.uischema.elements.map((_, index) => {
        if (this.collapse) return 12;
        const uiSchemaCols = this.appliedOptions?.cols?.[index];
        return uiSchemaCols !== undefined ? uiSchemaCols : false;
      });
    },
    rootStyle(): Record<string, string> {
      return {
        alignItems: 'flex-start',
        display: 'flex',
        flexDirection: this.collapse ? 'column' : 'row',
        gap: '1rem',
        width: '100%',
      };
    },
  },
  methods: {
    itemStyle(cols: number | false): Record<string, string> {
      const style = {
        display: 'flex',
        flex: '1 1 0',
        flexDirection: 'column',
        minWidth: '0',
        width: '100%',
      };
      if (!cols) return style;
      return { ...style, flexBasis: `${(cols / 12) * 100}%` };
    },
  },
});

export default layoutRenderer;
</script>
