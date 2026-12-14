<template>
  <section
    v-if="control.visible"
    ref="collectionRoot"
    tabindex="-1"
    :class="styles.listWithDetail.root"
  >
    <header :class="styles.listWithDetail.toolbar">
      <strong :class="styles.listWithDetail.label">{{ computedLabel }}</strong>
      <ArrayPanelToggle :panel="panel" :label="computedLabel" />
      <Button
        type="button"
        size="icon"
        :class="styles.listWithDetail.addButton"
        :disabled="collection.addDisabled"
        :aria-label="control.translations.addAriaLabel"
        :title="control.translations.addTooltip"
        v-bind="shadcnProps('AddButton')"
        @click="collection.add"
        ><PlusIcon aria-hidden="true"
      /></Button>
    </header>
    <CollectionFeedback :control="control" :reveal="collection.revealFirstError">
      <template #reveal="{ label, reveal }">
        <Button type="button" variant="ghost" size="sm" @click="reveal">{{ label }}</Button>
      </template>
    </CollectionFeedback>
    <ArrayPanelBody :panel="panel">
      <div v-if="collection.dataLength === 0" :class="styles.listWithDetail.noData">
        {{ control.translations.noDataMessage }}
      </div>
      <ListDetailPanes v-else :panes="RowDetailSplitter">
        <div class="jsonforms-shadcn-list-with-detail-list" role="list">
          <div
            v-for="index in collection.visibleIndices"
            :key="`${control.path}-${collection.dataLength}-${index}`"
            role="listitem"
            :class="[
              styles.listWithDetail.item,
              {
                'jsonforms-shadcn-list-with-detail-item-selected': collection.activeIndex === index,
              },
            ]"
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              class="jsonforms-shadcn-list-with-detail-select"
              :aria-pressed="collection.activeIndex === index"
              :data-array-item="index"
              @click="collection.select(index)"
            >
              <CollectionItemAvatar v-if="!input.appliedOptions.value.hideAvatar" :index="index" />
              <span :class="styles.listWithDetail.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="collection.foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </Button>
            <CollectionItemActions
              :collection="model"
              :index="index"
              :classes="styles.listWithDetail"
              action-class="jsonforms-shadcn-list-with-detail-actions"
            />
          </div>
        </div>
        <template #details>
          <div :class="styles.listWithDetail.itemContent">
            <DispatchRenderer
              v-if="collection.activeIndex !== undefined"
              :schema="collection.itemEditorSchema"
              :uischema="collection.foundUISchema"
              :path="composePaths(control.path, `${collection.activeIndex}`)"
              :enabled="control.enabled"
              :readonly="control.readonly"
              :renderers="control.renderers"
              :cells="control.cells"
            />
            <strong v-else>{{ control.translations.noSelection }}</strong>
          </div>
        </template>
      </ListDetailPanes>
      <ArrayItemPager :model="model" />
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="collection.removal" />
  </section>
</template>

<script setup lang="ts">
import RowDetailSplitter from '../complex/RowDetailSplitter.vue';
import CollectionItemActions from '../components/CollectionItemActions.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import ArrayItemPager from '../components/ArrayItemPager.vue';
import CollectionItemAvatar from '../components/CollectionItemAvatar.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ListDetailPanes,
  useArrayItems,
  ArrayPanelBody,
  CollectionFeedback,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { PlusIcon } from '@lucide/vue';
import { proxyRefs, ref } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { useShadcnArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useShadcnArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, styles, shadcnProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const collectionRoot = ref<HTMLElement>();
const active = ref<number[]>([]);
const model = useArrayItems(
  input,
  'listWithDetail',
  active,
  () => collectionRoot.value,
  panel.expand,
);
const collection = proxyRefs(model);
</script>

<style scoped>
.jsonforms-shadcn-list-with-detail {
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: var(--radius-lg, 0.5rem);
  padding: 1rem;
}
.jsonforms-shadcn-list-with-detail-toolbar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.jsonforms-shadcn-list-with-detail-label {
  flex: 1;
}
.jsonforms-shadcn-list-with-detail-validation {
  color: var(--jsonforms-shadcn-danger);
  font-weight: 700;
}
.jsonforms-shadcn-list-with-detail-list {
  max-height: 24rem;
  overflow: auto;
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: var(--radius-md, 0.375rem);
}
.jsonforms-shadcn-list-with-detail-item {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
}
.jsonforms-shadcn-list-with-detail-item-selected {
  background: var(--jsonforms-shadcn-muted-background);
}
.jsonforms-shadcn-list-with-detail-select {
  flex: 1;
  min-inline-size: 0;
  justify-content: flex-start;
}
.jsonforms-shadcn-list-with-detail-item-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jsonforms-shadcn-list-with-detail-actions {
  display: flex;
  gap: 0.25rem;
}
.jsonforms-shadcn-list-with-detail-item-content {
  min-width: 0;
}
.jsonforms-shadcn-list-with-detail-no-data {
  padding: 0.75rem 0;
  font-style: italic;
}
</style>
