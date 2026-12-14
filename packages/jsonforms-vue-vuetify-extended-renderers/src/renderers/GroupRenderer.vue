<template>
  <VCard
    v-if="showCard && hasGroupRegions(layout.uischema)"
    :class="groupClasses"
    :elevation="elevation"
    :outlined="bare"
    v-bind="vuetifyProps('v-card')"
  >
    <GroupRegions :layout="layout" :group="group" :item-class="styles.group.item">
      <template #disclosure="{ label, controls, expanded, toggle }">
        <VBtn
          type="button"
          variant="text"
          size="small"
          density="compact"
          :icon="expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
          class="jsonforms-group-disclosure"
          :aria-label="label"
          :aria-controls="controls"
          :aria-expanded="expanded"
          @click="toggle"
        />
      </template>
    </GroupRegions>
  </VCard>
  <VExpansionPanels
    v-else-if="showCollapse"
    :model-value="expanded"
    multiple
    @update:model-value="group.toggle()"
  >
    <VExpansionPanel value="group">
      <VExpansionPanelTitle :aria-label="groupLabel">
        {{ groupLabel }}
        <SectionDataIndicator v-if="group.hasData.value" />
        <ContainerValidationIndicator :element="layout.uischema" :path="layout.path" />
      </VExpansionPanelTitle>
      <VExpansionPanelText eager>
        <div>
          <DispatchRenderer
            v-for="{ element, index } in slots"
            :style="itemStyle(element, index)"
            :key="layout.path + '-' + index"
            v-bind="childProps(element)"
          />
        </div>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
  <VCard
    v-else-if="showCard"
    :class="groupClasses"
    :elevation="elevation"
    :outlined="bare"
    v-bind="vuetifyProps('v-card')"
  >
    <VCardTitle
      v-if="layout.label"
      :class="styles.group.label"
      v-bind="vuetifyProps('v-card-title')"
    >
      {{ layout.label }}
      <SectionDataIndicator v-if="group.hasData.value" />
      <ContainerValidationIndicator :element="layout.uischema" :path="layout.path" />
    </VCardTitle>
    <VCardText
      v-for="{ element, index, part } in slots"
      :key="layout.path + '-' + index"
      :class="styles.group.item"
      v-bind="vuetifyProps(`v-card-text[${index}]`)"
      :data-part="part"
      :style="itemStyle(element, index)"
    >
      <DispatchRenderer v-bind="childProps(element)" />
    </VCardText>
  </VCard>
</template>
<script setup lang="ts">
import type { Layout, UISchemaElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import {
  VBtn,
  VCard,
  VCardTitle,
  VCardText,
  VExpansionPanels,
  VExpansionPanel,
  VExpansionPanelTitle,
  VExpansionPanelText,
} from 'vuetify/components';
import { computed } from 'vue';
import {
  ContainerValidationIndicator,
  GroupRegions,
  SectionDataIndicator,
  useGroupState,
  useLayoutSlots,
  useGroupItemSizing,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions, styles, vuetifyProps } = useVuetifyLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const group = useGroupState(layout, appliedOptions);
const slots = useLayoutSlots(layout);
const itemStyle = useGroupItemSizing(layout, slots);
const showCollapse = computed(() => layout.value.visible && group.collapsible.value);
const showCard = computed(() => layout.value.visible);
const groupLabel = computed(() => layout.value.label || 'Group');
const expanded = computed(() => (group.collapsed.value ? [] : ['group']));
const bare = computed(() => !!appliedOptions.value.bare);
const elevation = computed(() => (bare.value ? undefined : 2));
const groupClasses = computed(() => [
  'my-1',
  'pa-0',
  styles.group.root,
  bare.value && styles.group.bare,
  appliedOptions.value.alignLeft && styles.group.alignLeft,
]);
function childProps(uischema: UISchemaElement) {
  const { schema, path, enabled, readonly, renderers, cells } = layout.value;
  return { schema, uischema, path, enabled, readonly, renderers, cells };
}
</script>

<style scoped>
.group.group-bare {
  border: 0;
}
.group-bare > .group-label,
.group-bare > .group-item {
  padding-right: 0;
}
.group-align-left > .group-label,
.group-align-left > .group-item {
  padding-left: 0;
}
</style>
