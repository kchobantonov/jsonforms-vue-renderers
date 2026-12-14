<template>
  <VContainer
    v-if="layout.visible && slots.length"
    :fill-height="vertical"
    :class="layoutStyles.root"
    v-bind="vuetifyProps('v-container')"
  >
    <template v-if="vertical">
      <VRow v-for="slot in slots" :key="slot.index" v-bind="vuetifyProps(`v-row[${slot.index}]`)">
        <VCol
          cols="12"
          :class="layoutStyles.item"
          v-bind="vuetifyProps('v-col')"
          :data-part="slot.part"
        >
          <DispatchRenderer v-bind="childProps(slot.element)" />
        </VCol>
      </VRow>
    </template>
    <VRow v-else v-bind="vuetifyProps('v-row')">
      <VCol
        v-for="slot in slots"
        :key="slot.index"
        :class="layoutStyles.item"
        v-bind="vuetifyProps(`v-col[${slot.index}]`)"
        :cols="collapsed ? 12 : (vuetifyProps(`v-col[${slot.index}]`)?.cols ?? false)"
        :data-part="slot.part"
      >
        <DispatchRenderer v-bind="childProps(slot.element)" />
      </VCol>
    </VRow>
  </VContainer>
</template>

<script setup lang="ts">
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  useLayoutSlots,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout, UISchemaElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import { useDisplay } from 'vuetify';
import { VCol, VContainer, VRow } from 'vuetify/components';

const props = defineProps(rendererProps<Layout>());
const { layout, styles, appliedOptions, vuetifyProps } = useVuetifyLayout(
  useJsonFormsLayout(props),
);
const vertical = computed(() => layout.value.uischema.type !== 'HorizontalLayout');
const layoutStyles = computed(() =>
  vertical.value ? styles.verticalLayout : styles.horizontalLayout,
);
const display = useDisplay();
const breakpoints = {
  xs: display.xs,
  sm: display.smAndDown,
  md: display.mdAndDown,
  lg: display.lgAndDown,
  xl: display.xlAndDown,
};
const collapsed = computed(
  () =>
    breakpoints[appliedOptions.value.breakHorizontal as keyof typeof breakpoints]?.value ?? false,
);
const slots = useLayoutSlots(layout);
const childProps = (uischema: UISchemaElement) => {
  const { schema, path, enabled, readonly, renderers, cells } = layout.value;
  return { schema, uischema, path, enabled, readonly, renderers, cells };
};
</script>
