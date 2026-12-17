<template>
  <VCard
    v-if="control.visible"
    ref="collectionRoot"
    tabindex="-1"
    :class="style.root"
    v-bind="vuetifyProps('v-card')"
  >
    <VCardTitle class="px-2 px-sm-4" :class="style.title" v-bind="vuetifyProps('v-card-title')">
      <VToolbar flat :class="style.toolbar" v-bind="vuetifyProps('v-toolbar')">
        <VToolbarTitle :class="style.label">{{ computedLabel }}</VToolbarTitle>
        <VSpacer />
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <slot name="toolbar-elements" v-bind="addSlotProps">
          <CollectionAddButton
            :class="style.addButton"
            :icon="icons.current.value.itemAdd"
            :label="control.translations.addAriaLabel"
            :tooltip="control.translations.addTooltip"
            :disabled="addDisabled"
            @add="add"
          />
        </slot>
      </VToolbar>
    </VCardTitle>
    <VCardText class="px-2 px-sm-4" v-bind="vuetifyProps('v-card-text')">
      <ArrayCollectionFeedback :control="control" :reveal="collection.revealFirstError" />
      <ArrayPanelBody :panel="panel">
        <VContainer fluid class="pa-0" :class="style.container">
          <VExpansionPanels accordion v-model="expanded" v-bind="panelsProps">
            <VExpansionPanel
              v-for="index in visibleIndices"
              :value="index"
              :key="index"
              :class="style.item"
            >
              <div class="array-item-header">
                <VExpansionPanelTitle :class="[style.itemHeader, 'array-item-title', 'py-0']">
                  <NativeCollectionItemHeading
                    :index="index"
                    :element="detail"
                    :path="composePaths(control.path, String(index))"
                    :label="childLabelForIndex(index)"
                    :label-class="style.itemLabel"
                    :hide-avatar="appliedOptions.hideAvatar"
                    active
                  />
                </VExpansionPanelTitle>
                <div class="array-item-actions d-flex align-center">
                  <ArrayTableRowActions :actions="itemActions(index)" />
                </div>
              </div>
              <VExpansionPanelText class="array-item-content" :class="style.itemContent">
                <ListItemDetail
                  :control="control"
                  :schema="itemEditorSchema"
                  :layout="detail"
                  :index="index"
                  :validation-summary="SectionValidationSummary"
                />
              </VExpansionPanelText>
            </VExpansionPanel>
          </VExpansionPanels>
        </VContainer>
        <VContainer v-if="length === 0" fluid class="px-0" :class="style.noData">{{
          control.translations.noDataMessage
        }}</VContainer>
        <CollectionPager
          v-bind="collection.pagerProps.value"
          @page="collection.goToPage"
          @size="collection.changePageSize"
          @issue="collection.revealIssue"
        />
      </ArrayPanelBody>
    </VCardText>
    <VCardActions v-if="$slots.actions" class="pb-8" v-bind="vuetifyProps('v-card-actions')">
      <slot name="actions" v-bind="addSlotProps" />
    </VCardActions>
    <CollectionRemoveDialog :removal="removal" />
  </VCard>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayCollectionFeedback from '../components/ArrayCollectionFeedback.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import CollectionPager from '../components/CollectionPager.vue';
import { ListItemDetail, ArrayPanelBody } from '@chobantonov/jsonforms-vue-extended-renderers';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { useNested } from '@jsonforms/vue-vuetify';
import { computed, ref, type ComponentPublicInstance } from 'vue';
import {
  VCard,
  VCardActions,
  VCardText,
  VCardTitle,
  VContainer,
  VExpansionPanel,
  VExpansionPanels,
  VExpansionPanelText,
  VExpansionPanelTitle,
  VSpacer,
  VToolbar,
  VToolbarTitle,
} from 'vuetify/components';
import ArrayTableRowActions from './ArrayTableRowActions.vue';
import CollectionAddButton from './CollectionAddButton.vue';
import NativeCollectionItemHeading from './NativeCollectionItemHeading.vue';
import { useVuetifyCollection } from './useVuetifyCollection';

const props = defineProps(rendererProps<ControlElement>());
const collectionRoot = ref<ComponentPublicInstance>();
const active = ref<number[]>([]);
const {
  control,
  appliedOptions,
  styles,
  visibleIndices,
  collection,
  panel,
  icons,
  length,
  detail,
  itemEditorSchema,
  vuetifyProps,
  computedLabel,
  childLabelForIndex,
  addDisabled,
  add,
  removal,
  itemActions,
} = useVuetifyCollection(props, 'arrayLayout', active, () => collectionRoot.value?.$el);
const style = styles.arrayList;
useNested('array');
if (length.value && !(panel.initial.value ?? appliedOptions.value.initCollapsed)) {
  active.value = [0];
}
const expanded = computed({
  get: () => active.value[0],
  set: (index: number | undefined) => {
    void collection.select(index ?? undefined);
  },
});
const panelsProps = computed(() => ({
  flat: false,
  focusable: true,
  ...vuetifyProps('v-expansion-panels'),
}));

const addSlotProps = computed(() => ({
  addClass: style.addButton,
  addDisabled: addDisabled.value,
  addClick: add,
  control: control.value,
  appliedOptions: appliedOptions.value,
  styles,
  icons,
}));
</script>
<style scoped>
.array-item-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
}

/* Let the native title and its overlay span the header while actions remain sibling buttons. */
.array-item-title {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  grid-row: 1;
}

.array-item-title :deep(.v-expansion-panel-title__icon) {
  grid-column: 3;
}

.array-item-actions {
  grid-column: 2;
  grid-row: 1;
  align-self: center;
  z-index: 1;
}

/* Each nested array shares the panel's content width with a small inset. */
.array-item-content > :deep(.v-expansion-panel-text__wrapper) {
  padding-inline: 8px;
}

:deep(.v-toolbar__content) {
  padding-inline-start: 0;
}
</style>
