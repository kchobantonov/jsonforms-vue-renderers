<template>
  <VContainer
    v-if="control.visible"
    ref="collectionRoot"
    tabindex="-1"
    fill-height
    :class="style.root"
  >
    <VRow>
      <VCol class="pa-0">
        <VToolbar flat :class="style.toolbar">
          <VToolbarTitle :class="style.label">{{ computedLabel }}</VToolbarTitle>
          <VSpacer />
          <ArrayPanelToggle :panel="panel" :label="computedLabel" />
          <CollectionAddButton
            :class="style.addButton"
            :icon="icons.current.value.itemAdd"
            :label="control.translations.addAriaLabel"
            :tooltip="control.translations.addTooltip"
            :disabled="addDisabled"
            @add="add"
          />
        </VToolbar>
      </VCol>
    </VRow>
    <ArrayCollectionFeedback :control="control" :reveal="collection.revealFirstError" />
    <ArrayPanelBody :panel="panel">
      <VRow v-if="length === 0" :class="style.noData"
        ><VCol>{{ control.translations.noDataMessage }}</VCol></VRow
      >
      <ListDetailPanes v-else :panes="VSplitPanePair">
        <VList :selected="selection" @update:selected="collection.select($event[0])">
          <VVirtualScroll
            ref="list"
            :items="visibleIndices"
            :item-height="64"
            :height="Math.min(visibleIndices.length * 64, 384)"
          >
            <template #default="{ item: index }">
              <VListItem dense :value="index" :class="style.item">
                <NativeCollectionItemHeading
                  :index="index"
                  :element="detail"
                  :path="composePaths(control.path, String(index))"
                  :label="childLabelForIndex(index)"
                  :label-class="style.itemLabel"
                  :active="selectedIndex === index"
                  :hide-avatar="appliedOptions.hideAvatar"
                />
                <template #append><ArrayTableRowActions :actions="itemActions(index)" /></template>
              </VListItem>
            </template>
          </VVirtualScroll>
        </VList>
        <template #details>
          <VSheet v-if="selectedIndex === undefined" class="flex-grow-1">
            <span class="text-title-large">{{ control.translations.noSelection }}</span>
          </VSheet>
          <VSheet v-else :class="style.itemContent">
            <DispatchRenderer
              :schema="itemEditorSchema"
              :uischema="detail"
              :path="composePaths(control.path, String(selectedIndex))"
              :enabled="control.enabled"
              :readonly="control.readonly"
              :renderers="control.renderers"
              :cells="control.cells"
            />
          </VSheet>
        </template>
      </ListDetailPanes>
      <CollectionPager
        v-bind="collection.pagerProps.value"
        @page="collection.goToPage"
        @size="collection.changePageSize"
        @issue="collection.revealIssue"
      />
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="removal" />
  </VContainer>
</template>

<script setup lang="ts">
import VSplitPanePair from '../components/VSplitPanePair.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayCollectionFeedback from '../components/ArrayCollectionFeedback.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import CollectionPager from '../components/CollectionPager.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ArrayPanelBody,
  ListDetailPanes,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { computed, ref, useTemplateRef, type ComponentPublicInstance } from 'vue';
import {
  VCol,
  VContainer,
  VList,
  VListItem,
  VRow,
  VSheet,
  VSpacer,
  VToolbar,
  VToolbarTitle,
  VVirtualScroll,
} from 'vuetify/components';
import ArrayTableRowActions from './ArrayTableRowActions.vue';
import CollectionAddButton from './CollectionAddButton.vue';
import NativeCollectionItemHeading from './NativeCollectionItemHeading.vue';
import { useVuetifyCollection } from './useVuetifyCollection';

const props = defineProps(rendererProps<ControlElement>());
const collectionRoot = ref<ComponentPublicInstance>();
const selection = ref<number[]>([]);
const list = useTemplateRef<InstanceType<typeof VVirtualScroll>>('list');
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
  computedLabel,
  childLabelForIndex,
  addDisabled,
  add,
  itemActions,
  removal,
} = useVuetifyCollection(
  props,
  'listWithDetail',
  selection,
  () => collectionRoot.value?.$el,
  (index) => list.value?.scrollToIndex(index),
);
const style = styles.listWithDetail;
const selectedIndex = computed(() => selection.value[0]);
</script>
