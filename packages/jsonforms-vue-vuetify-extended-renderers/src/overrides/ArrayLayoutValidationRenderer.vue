<template>
  <VCard v-if="control.visible" :class="style.root" v-bind="vuetifyProps('v-card')">
    <VCardTitle :class="style.title" v-bind="vuetifyProps('v-card-title')">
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
            @add="addAndExpand"
          />
        </slot>
      </VToolbar>
    </VCardTitle>
    <VCardText v-bind="vuetifyProps('v-card-text')">
      <CollectionFeedback :control="control" />
      <ArrayPanelBody :panel="panel">
        <VContainer :class="style.container">
          <VRow class="justify-center">
            <VExpansionPanels accordion v-model="expanded" v-bind="panelsProps">
              <VExpansionPanel
                v-for="(_, index) in items"
                :key="control.path + '-' + length + '-' + index"
                :class="style.item"
              >
                <VExpansionPanelTitle :class="[style.itemHeader, 'py-0']">
                  <span class="jsonforms-vuetify-expansion-heading" :class="style.itemContainer">
                    <NativeCollectionItemHeading
                      :index="index"
                      :element="detail"
                      :path="composePaths(control.path, String(index))"
                      :label="childLabelForIndex(index)"
                      :label-class="style.itemLabel"
                      :hide-avatar="appliedOptions.hideAvatar"
                      active
                    />
                    <ArrayTableRowActions :actions="itemActions(index, requestRemoval)" />
                  </span>
                </VExpansionPanelTitle>
                <VExpansionPanelText :class="style.itemContent">
                  <DispatchRenderer
                    :schema="itemEditorSchema"
                    :uischema="detail"
                    :path="composePaths(control.path, String(index))"
                    :enabled="control.enabled"
                    :readonly="control.readonly"
                    :renderers="control.renderers"
                    :cells="control.cells"
                  />
                </VExpansionPanelText>
              </VExpansionPanel>
            </VExpansionPanels>
          </VRow>
        </VContainer>
        <VContainer v-if="length === 0" :class="style.noData">{{
          control.translations.noDataMessage
        }}</VContainer>
      </ArrayPanelBody>
    </VCardText>
    <VCardActions v-if="$slots.actions" class="pb-8" v-bind="vuetifyProps('v-card-actions')">
      <slot name="actions" v-bind="addSlotProps" />
    </VCardActions>
    <VDialog
      :model-value="pendingRemoval !== undefined"
      max-width="600"
      @update:model-value="dismissRemoval"
    >
      <VCard>
        <VCardTitle class="text-headline-small">{{
          control.translations.deleteDialogTitle
        }}</VCardTitle>
        <VCardText>{{ control.translations.deleteDialogMessage }}</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn variant="text" @click="dismissRemoval(false)">{{
            control.translations.deleteDialogDecline
          }}</VBtn>
          <VBtn variant="text" @click="confirmRemoval">{{
            control.translations.deleteDialogAccept
          }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </VCard>
</template>

<script setup lang="ts">
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import { ArrayPanelBody, CollectionFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps } from '@jsonforms/vue';
import { useNested } from '@jsonforms/vue-vuetify';
import { computed, ref, shallowRef } from 'vue';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VCardTitle,
  VContainer,
  VDialog,
  VExpansionPanel,
  VExpansionPanels,
  VExpansionPanelText,
  VExpansionPanelTitle,
  VRow,
  VSpacer,
  VToolbar,
  VToolbarTitle,
} from 'vuetify/components';
import ArrayTableRowActions from './ArrayTableRowActions.vue';
import CollectionAddButton from './CollectionAddButton.vue';
import NativeCollectionItemHeading from './NativeCollectionItemHeading.vue';
import { useVuetifyCollection } from './useVuetifyCollection';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  styles,
  items,
  icons,
  length,
  detail,
  itemEditorSchema,
  vuetifyProps,
  computedLabel,
  childLabelForIndex,
  addDisabled,
  add,
  remove,
  itemActions,
} = useVuetifyCollection(props);
const style = styles.arrayList;
useNested('array');
const panel = useArrayPanelState(control);
const expanded = ref<number | null>(
  (panel.initial.value ?? appliedOptions.value.initCollapsed) ? null : 0,
);
const pendingRemoval = shallowRef<{ path: string; index: number; item: unknown }>();
const panelsProps = computed(() => ({
  flat: false,
  focusable: true,
  ...vuetifyProps('v-expansion-panels'),
}));

function addAndExpand() {
  const index = length.value;
  add();
  if (!appliedOptions.value.collapseNewItems && length.value > index) expanded.value = index;
}
const addSlotProps = computed(() => ({
  addClass: style.addButton,
  addDisabled: addDisabled.value,
  addClick: addAndExpand,
  control: control.value,
  appliedOptions: appliedOptions.value,
  styles,
  icons,
}));
function requestRemoval(index: number) {
  pendingRemoval.value = { path: control.value.path, index, item: control.value.data[index] };
}
function dismissRemoval(open: boolean) {
  if (!open) pendingRemoval.value = undefined;
}
function confirmRemoval() {
  const selected = pendingRemoval.value;
  pendingRemoval.value = undefined;
  if (
    selected &&
    selected.path === control.value.path &&
    Object.is(selected.item, control.value.data?.[selected.index])
  ) {
    remove(selected.index);
  }
}
</script>
<style scoped>
.jsonforms-vuetify-expansion-heading {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-inline-size: 0;
}
.jsonforms-vuetify-expansion-heading > :first-child {
  margin-inline-end: auto;
}
:deep(.v-toolbar__content) {
  padding-inline-start: 0;
}
</style>
