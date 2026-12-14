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
    <CollectionFeedback :control="control" />
    <ArrayPanelBody :panel="panel">
      <VRow v-if="length === 0" :class="style.noData"
        ><VCol>{{ control.translations.noDataMessage }}</VCol></VRow
      >
      <VRow v-else>
        <VCol class="flex-shrink-1 flex-grow-0 pa-0">
          <VList v-model:selected="selection">
            <VVirtualScroll
              :items="items"
              :item-height="64"
              :min-height="256"
              :max-height="384"
              :min-width="listWidth"
              max-width="350"
            >
              <template #default="{ index }">
                <VListItem dense :value="index" :class="style.item">
                  <NativeCollectionItemHeading
                    :index="index"
                    :element="detail"
                    :path="composePaths(control.path, String(index))"
                    :label="childLabelForIndex(index)"
                    :label-class="style.itemLabel"
                    :active="selectedIndex === index"
                  />
                  <template #append
                    ><ArrayTableRowActions :actions="itemActions(index)"
                  /></template>
                </VListItem>
              </template>
            </VVirtualScroll>
          </VList>
        </VCol>
        <VCol v-if="selectedIndex === undefined" class="flex-grow-1">
          <span class="text-title-large">{{ control.translations.noSelection }}</span>
        </VCol>
        <VCol v-else :class="['flex-shrink-0 flex-grow-1', style.itemContent]">
          <DispatchRenderer
            :schema="itemEditorSchema"
            :uischema="detail"
            :path="composePaths(control.path, String(selectedIndex))"
            :enabled="control.enabled"
            :readonly="control.readonly"
            :renderers="control.renderers"
            :cells="control.cells"
          />
        </VCol>
      </VRow>
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="removal" />
  </VContainer>
</template>

<script setup lang="ts">
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import { ArrayPanelBody, CollectionFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { DispatchRenderer, rendererProps } from '@jsonforms/vue';
import { computed, ref, type ComponentPublicInstance } from 'vue';
import {
  VCol,
  VContainer,
  VList,
  VListItem,
  VRow,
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
const {
  control,
  styles,
  items,
  icons,
  length,
  detail,
  itemEditorSchema,
  computedLabel,
  appliedOptions,
  childLabelForIndex,
  addDisabled,
  add,
  itemActions,
  removal,
} = useVuetifyCollection(props, 'listWithDetail', selection, () => collectionRoot.value?.$el);
const style = styles.listWithDetail;
const panel = useArrayPanelState(control);
const selectedIndex = computed(() => selection.value[0]);
const listWidth = computed(() => (appliedOptions.value.showSortButtons ? 350 : 250));
</script>
