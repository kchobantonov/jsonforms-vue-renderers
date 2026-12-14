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
          <GroupItems v-bind="itemProps" />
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
    <GroupItems
      v-bind="itemProps"
      :item-component="VCardText"
      :item-class="styles.group.item"
      :item-props="cardItemProps"
    />
  </VCard>
</template>
<script setup lang="ts">
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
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
  GroupItems,
  GroupRegions,
  SectionDataIndicator,
  useGroupState,
  useGroupItems,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasGroupRegions } from '@chobantonov/jsonforms-vue-renderer-common';
const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions, styles, vuetifyProps } = useVuetifyLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const group = useGroupState(layout, appliedOptions);
const itemProps = useGroupItems(layout);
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
const cardItemProps = (index: number) => vuetifyProps(`v-card-text[${index}]`);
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
