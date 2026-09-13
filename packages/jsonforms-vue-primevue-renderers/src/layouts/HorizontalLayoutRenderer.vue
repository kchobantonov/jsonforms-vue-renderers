<template>
  <HorizontalColumnsRenderer v-if="useColumns" v-bind="$props" />
  <div
    v-else-if="layout.visible && elements.length > 0"
    :class="[styles.horizontalLayout.root, 'grid']"
  >
    <div
      v-for="(element, index) in elements"
      :key="`${layout.path}-${index}`"
      :class="[styles.horizontalLayout.item, columnClasses(index)]"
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
import { HorizontalColumnsRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type Layout, type UISchemaElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent } from 'vue';
import { usePrimeVueLayout } from '../util';

// Maps the JSON Forms `breakHorizontal` option to a PrimeFlex responsive
// breakpoint prefix. Below that breakpoint the columns stack full width
// (`col-12`); at and above it the per-element width applies. PrimeFlex
// breakpoints are sm=576px, md=768px, lg=992px, xl=1200px; it has no `xs`
// prefix, so `xs` falls back to `sm`.
const BREAK_PREFIX: Record<string, string> = {
  xs: 'sm',
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
};

const layoutRenderer = defineComponent({
  name: 'horizontal-layout-renderer',
  components: {
    DispatchRenderer,
    HorizontalColumnsRenderer,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    // PrimeVue ships no Row/Col grid component; it recommends utility classes,
    // so the horizontal layout uses the PrimeFlex grid (`grid` + `col`).
    return usePrimeVueLayout(useJsonFormsLayout(props));
  },
  computed: {
    useColumns(): boolean {
      return (
        this.elements.some(
          (element) => element.options?.columns !== undefined,
        ) ||
        (!this.appliedOptions.breakHorizontal &&
          !this.appliedOptions.cols &&
          !this.appliedOptions.primevue)
      );
    },
    elements(): UISchemaElement[] {
      return (this.layout.uischema as Layout).elements;
    },
  },
  methods: {
    // Per-element PrimeFlex column classes, mirroring Vuetify's v-col semantics:
    // - explicit width via options.primevue['Col[i]'].cols (1..12), falling
    //   back to options.cols[i]; otherwise the element is auto-sized and shares
    //   the row equally (PrimeFlex `col`).
    // - with `breakHorizontal`, every element stacks full width below the
    //   mapped breakpoint and takes its column width at/above it.
    columnClasses(index: number): string {
      const override =
        this.primevueProps(`Col[${index}]`)?.cols ??
        (this.appliedOptions.cols as number[] | undefined)?.[index];
      const base =
        typeof override === 'number'
          ? `col-${Math.min(12, Math.max(1, Math.floor(override)))}`
          : 'col';

      const bp = this.appliedOptions.breakHorizontal as string | undefined;
      const prefix = bp ? BREAK_PREFIX[bp] : undefined;
      return prefix ? `col-12 ${prefix}:${base}` : base;
    },
  },
});

export default layoutRenderer;
</script>
