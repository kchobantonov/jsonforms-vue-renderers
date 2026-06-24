<template>
  <div
    v-if="layout.visible && (layout.uischema as Layout).elements.length > 0"
    :class="[
      styles.horizontalLayout.root,
      'jsonforms-primevue-horizontal-layout',
      { 'jsonforms-primevue-horizontal-layout-collapsed': collapse },
    ]"
  >
    <div
      v-for="(element, index) in (layout.uischema as Layout).elements"
      :key="`${layout.path}-${index}`"
      :class="[
        styles.horizontalLayout.item,
        'jsonforms-primevue-horizontal-layout-item',
        columnClass(cols[index]),
      ]"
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
  },
  methods: {
    columnClass(cols: number | false): string {
      return cols ? `jsonforms-primevue-col-${cols}` : 'jsonforms-primevue-col-auto';
    },
  },
});

export default layoutRenderer;
</script>

<style scoped>
.jsonforms-primevue-horizontal-layout {
  align-items: flex-start;
  display: flex;
  flex-direction: row;
  gap: 1rem;
  width: 100%;
}

.jsonforms-primevue-horizontal-layout-collapsed {
  flex-direction: column;
}

.jsonforms-primevue-horizontal-layout-item {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}

.jsonforms-primevue-col-auto {
  flex-basis: 0;
}

.jsonforms-primevue-col-1 {
  flex-basis: 8.333333%;
}

.jsonforms-primevue-col-2 {
  flex-basis: 16.666667%;
}

.jsonforms-primevue-col-3 {
  flex-basis: 25%;
}

.jsonforms-primevue-col-4 {
  flex-basis: 33.333333%;
}

.jsonforms-primevue-col-5 {
  flex-basis: 41.666667%;
}

.jsonforms-primevue-col-6 {
  flex-basis: 50%;
}

.jsonforms-primevue-col-7 {
  flex-basis: 58.333333%;
}

.jsonforms-primevue-col-8 {
  flex-basis: 66.666667%;
}

.jsonforms-primevue-col-9 {
  flex-basis: 75%;
}

.jsonforms-primevue-col-10 {
  flex-basis: 83.333333%;
}

.jsonforms-primevue-col-11 {
  flex-basis: 91.666667%;
}

.jsonforms-primevue-col-12 {
  flex-basis: 100%;
}
</style>
