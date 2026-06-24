<template>
  <Card
    v-if="layout.visible"
    :class="classes"
    :style="cardStyle"
    v-bind="primevueProps('Card')"
  >
    <template #title v-if="layout.label">
      <span :class="styles.group.label" :style="labelStyle">{{
        layout.label
      }}</span>
    </template>

    <template #content>
      <template
        v-for="(element, index) in (layout.uischema as Layout).elements"
        :key="`${layout.path}-${(layout.uischema as Layout).elements.length}-${index}`"
      >
        <div
          :class="styles.group.item"
          :style="itemStyle"
          v-bind="primevueProps(`CardContent[${index}]`)"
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
      </template>
    </template>
  </Card>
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
import Card from 'primevue/card';
import { usePrimeVueLayout } from '../util';

const layoutRenderer = defineComponent({
  name: 'group-renderer',
  components: {
    DispatchRenderer,
    Card,
  },
  props: {
    ...rendererProps<Layout>(),
  },
  setup(props: RendererProps<Layout>) {
    return usePrimeVueLayout(useJsonFormsLayout(props));
  },
  computed: {
    bare(): boolean {
      return !!this.appliedOptions.bare;
    },
    alignLeft(): boolean {
      return !!this.appliedOptions.alignLeft;
    },
    classes(): string {
      const classes = [`${this.styles.group.root}`];
      if (this.bare) {
        classes.push(`${this.styles.group.bare}`);
      }
      if (this.alignLeft) {
        classes.push(`${this.styles.group.alignLeft}`);
      }
      return classes.join(' ');
    },
    cardStyle(): Record<string, string> {
      const style: Record<string, string> = {
        marginBlock: '0.25rem',
      };

      if (this.bare) {
        style.border = '0';
      }

      return style;
    },
    labelStyle(): Record<string, string> {
      return this.groupContentStyle;
    },
    itemStyle(): Record<string, string> {
      return this.groupContentStyle;
    },
    groupContentStyle(): Record<string, string> {
      const style: Record<string, string> = {};

      if (this.bare) {
        style.paddingRight = '0';
      }
      if (this.alignLeft) {
        style.paddingLeft = '0';
      }

      return style;
    },
  },
});

export default layoutRenderer;
</script>
