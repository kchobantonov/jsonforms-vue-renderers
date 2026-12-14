<template>
  <section v-if="control.visible" ref="collectionRoot" tabindex="-1" :class="styles.arrayList.root">
    <header :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ computedLabel }}</strong>
      <ArrayPanelToggle :panel="panel" :label="computedLabel" />
      <Button
        type="button"
        size="icon"
        :class="styles.arrayList.addButton"
        :disabled="collection.addDisabled"
        :aria-label="control.translations.addAriaLabel"
        :title="control.translations.addTooltip"
        v-bind="shadcnProps('AddButton')"
        @click="collection.add"
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </header>
    <CollectionFeedback :control="control" :reveal="collection.revealFirstError">
      <template #reveal="{ label, reveal }">
        <Button type="button" variant="ghost" size="sm" @click="reveal">{{ label }}</Button>
      </template>
    </CollectionFeedback>
    <ArrayPanelBody :panel="panel">
      <Accordion
        v-if="collection.dataLength > 0"
        v-model="collection.activeKey"
        type="single"
        collapsible
        :class="styles.arrayList.container"
      >
        <AccordionItem
          v-for="index in collection.visibleIndices"
          :key="index"
          :value="`${index}`"
          :class="styles.arrayList.item"
        >
          <div :class="styles.arrayList.itemHeader">
            <AccordionTrigger :data-array-item="index">
              <CollectionItemAvatar v-if="!appliedOptions.hideAvatar" :index="index" />
              <span :class="styles.arrayList.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="collection.foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </AccordionTrigger>
            <CollectionItemActions
              :collection="model"
              :index="index"
              :classes="styles.arrayList"
              action-class="jsonforms-shadcn-array-item-actions"
            />
          </div>
          <AccordionContent>
            <div :class="styles.arrayList.itemContent">
              <DispatchRenderer
                :schema="collection.itemEditorSchema"
                :uischema="collection.foundUISchema"
                :path="composePaths(control.path, `${index}`)"
                :enabled="control.enabled"
                :readonly="control.readonly"
                :renderers="control.renderers"
                :cells="control.cells"
              />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <div v-else :class="styles.arrayList.noData">{{ control.translations.noDataMessage }}</div>
      <CollectionPager
        v-bind="collection.pagerProps"
        @page="collection.goToPage"
        @size="collection.changePageSize"
        @issue="collection.revealIssue"
      />
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="collection.removal" />
  </section>
</template>

<script setup lang="ts">
import CollectionItemActions from '../components/CollectionItemActions.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import CollectionPager from '../components/CollectionPager.vue';
import CollectionItemAvatar from '../components/CollectionItemAvatar.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@jsonforms-vue-shadcn-ui/accordion';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { useShadcnArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useShadcnArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, appliedOptions, styles, shadcnProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const collectionRoot = ref<HTMLElement>();
const active = ref<number[]>(
  (panel.initial.value ?? appliedOptions.value.initCollapsed) || !control.value.data?.length
    ? []
    : [0],
);
const model = useArrayItems(input, 'arrayLayout', active, () => collectionRoot.value, panel.expand);
const collection = proxyRefs(model);
</script>

<style scoped>
.jsonforms-shadcn-array-list {
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: var(--radius-lg, 0.5rem);
  padding: 1rem;
}
.jsonforms-shadcn-array-list-toolbar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  justify-content: space-between;
}
.jsonforms-shadcn-array-list-title {
  flex: 1;
}
.jsonforms-shadcn-array-list-validation,
.jsonforms-shadcn-array-item-error {
  color: var(--jsonforms-shadcn-danger);
  font-weight: 700;
}
.jsonforms-shadcn-array-list-item-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.jsonforms-shadcn-array-list-item-header :deep(.jsonforms-shadcn-accordion-header) {
  flex: 1;
  min-width: 0;
}
.jsonforms-shadcn-array-list-item-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jsonforms-shadcn-array-item-actions {
  display: flex;
  gap: 0.25rem;
}
.jsonforms-shadcn-array-list-item-content {
  padding: 0.75rem 0;
}
.jsonforms-shadcn-array-list-no-data {
  padding: 0.75rem 0;
  font-style: italic;
}
</style>
