<template>
  <section v-if="control.visible" :class="styles.arrayList.root">
    <header :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ computedLabel }}</strong>
      <ArrayPanelToggle :panel="panel" :label="computedLabel" />
      <Button
        type="button"
        size="icon"
        :class="styles.arrayList.addButton"
        :disabled="addDisabled"
        :aria-label="control.translations.addAriaLabel"
        :title="control.translations.addTooltip"
        v-bind="shadcnProps('AddButton')"
        @click="add"
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </header>
    <CollectionFeedback :control="control" />
    <ArrayPanelBody :panel="panel">
      <Accordion
        v-if="dataLength > 0"
        v-model="expandedItems"
        type="multiple"
        :class="styles.arrayList.container"
      >
        <AccordionItem
          v-for="(_item, index) in items"
          :key="`${control.path}-${dataLength}-${index}`"
          :value="`${index}`"
          :class="styles.arrayList.item"
        >
          <div :class="styles.arrayList.itemHeader">
            <AccordionTrigger :data-array-item="index">
              <span class="jsonforms-shadcn-array-index">{{ index + 1 }}</span>
              <span :class="styles.arrayList.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </AccordionTrigger>
            <div class="jsonforms-shadcn-array-item-actions">
              <Button
                v-if="appliedOptions.showSortButtons"
                type="button"
                variant="outline"
                size="icon-xs"
                :class="styles.arrayList.itemMoveUp"
                :disabled="index === 0 || !isControlEditable(control)"
                :aria-label="control.translations.upAriaLabel"
                :title="control.translations.up"
                @click="moveUp(index)"
                ><ChevronUpIcon aria-hidden="true"
              /></Button>
              <Button
                v-if="appliedOptions.showSortButtons"
                type="button"
                variant="outline"
                size="icon-xs"
                :class="styles.arrayList.itemMoveDown"
                :disabled="index === dataLength - 1 || !isControlEditable(control)"
                :aria-label="control.translations.downAriaLabel"
                :title="control.translations.down"
                @click="moveDown(index)"
                ><ChevronDownIcon aria-hidden="true"
              /></Button>
              <Button
                type="button"
                variant="destructive"
                size="icon-xs"
                :class="styles.arrayList.itemDelete"
                :disabled="removeDisabled"
                :aria-label="control.translations.removeAriaLabel"
                :title="control.translations.removeTooltip"
                @click="remove(index)"
                ><Trash2Icon aria-hidden="true"
              /></Button>
            </div>
          </div>
          <AccordionContent>
            <div :class="styles.arrayList.itemContent">
              <DispatchRenderer
                :schema="itemEditorSchema"
                :uischema="foundUISchema"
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
    </ArrayPanelBody>
  </section>
</template>

<script setup lang="ts">
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  arrayItemEditorSchema,
  findArrayItemDetail,
  ArrayPanelBody,
  CollectionFeedback,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, createDefaultValue, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, Trash2Icon } from '@lucide/vue';
import { computed, ref } from 'vue';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@jsonforms-vue-shadcn-ui/accordion';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { isControlEditable, useShadcnArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useShadcnArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, appliedOptions, styles, shadcnProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const items = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
const dataLength = computed(() => items.value.length);
const expandedItems = ref<string[]>(
  (panel.initial.value ?? appliedOptions.value.initCollapsed) || dataLength.value === 0
    ? []
    : ['0'],
);
const itemEditorSchema = computed(() => arrayItemEditorSchema(control.value.schema));
const foundUISchema = computed(() => findArrayItemDetail(control.value));
const addDisabled = computed(
  () =>
    !isControlEditable(control.value) ||
    (appliedOptions.value.restrict &&
      control.value.arraySchema?.maxItems !== undefined &&
      dataLength.value >= control.value.arraySchema.maxItems),
);
const removeDisabled = computed(
  () =>
    !isControlEditable(control.value) ||
    (appliedOptions.value.restrict &&
      control.value.arraySchema?.minItems !== undefined &&
      dataLength.value <= control.value.arraySchema.minItems),
);
const add = () => {
  const newIndex = dataLength.value;
  input.addItem(
    control.value.path,
    createDefaultValue(control.value.schema, control.value.rootSchema),
  )();
  if (!appliedOptions.value.collapseNewItems) expandedItems.value = [`${newIndex}`];
};
const remove = (index: number) => input.removeItems?.(control.value.path, [index])();
const moveUp = (index: number) => input.moveUp?.(control.value.path, index)();
const moveDown = (index: number) => input.moveDown?.(control.value.path, index)();
</script>

<style scoped>
.jsonforms-shadcn-array-list {
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: 0.5rem;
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
.jsonforms-shadcn-array-index {
  display: inline-grid;
  place-items: center;
  min-width: 1.75rem;
  height: 1.75rem;
  border-radius: 999px;
  background: var(--jsonforms-shadcn-muted-background);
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
