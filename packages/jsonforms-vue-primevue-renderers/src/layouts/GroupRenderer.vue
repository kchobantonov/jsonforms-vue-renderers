<template>
  <Card
    v-if="layout.visible"
    :class="classes"
    v-bind="primevueProps('Card')"
  >
    <template #title v-if="layout.label">
      <span :class="[styles.group.label, 'jsonforms-primevue-group-label']">{{
        layout.label
      }}</span>
    </template>

    <template #content>
      <template
        v-for="(element, index) in (layout.uischema as Layout).elements"
        :key="`${layout.path}-${(layout.uischema as Layout).elements.length}-${index}`"
      >
        <div
          :class="[styles.group.item, 'jsonforms-primevue-group-item']"
          v-bind="primevueProps(`CardContent[${index}]`)"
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
      const classes = [`${this.styles.group.root}`, 'jsonforms-primevue-group'];
      if (this.bare) {
        classes.push(`${this.styles.group.bare}`, 'jsonforms-primevue-group-bare');
      }
      if (this.alignLeft) {
        classes.push(
          `${this.styles.group.alignLeft}`,
          'jsonforms-primevue-group-align-left',
        );
      }
      return classes.join(' ');
    },
  },
});

export default layoutRenderer;
</script>

<style scoped>
.jsonforms-primevue-group {
  margin-block: 0.25rem;
}

.jsonforms-primevue-group-bare {
  border: 0;
}

.jsonforms-primevue-group-bare .jsonforms-primevue-group-label,
.jsonforms-primevue-group-bare .jsonforms-primevue-group-item {
  padding-right: 0;
}

.jsonforms-primevue-group-align-left .jsonforms-primevue-group-label,
.jsonforms-primevue-group-align-left .jsonforms-primevue-group-item {
  padding-left: 0;
}
</style>
