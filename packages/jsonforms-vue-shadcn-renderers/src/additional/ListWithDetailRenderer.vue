<template>
  <section v-if="control.visible" :class="styles.listWithDetail.root">
    <header :class="styles.listWithDetail.toolbar">
      <strong :class="styles.listWithDetail.label">{{ computedLabel }}</strong>
      <ArrayPanelToggle :panel="panel" :label="computedLabel" />
      <Button
        type="button"
        size="icon"
        :class="styles.listWithDetail.addButton"
        :disabled="addDisabled"
        :aria-label="control.translations.addAriaLabel"
        :title="control.translations.addTooltip"
        v-bind="shadcnProps('AddButton')"
        @click="add"
        ><PlusIcon aria-hidden="true"
      /></Button>
    </header>
    <CollectionFeedback :control="control" />
    <ArrayPanelBody :panel="panel">
      <div v-if="dataLength === 0" :class="styles.listWithDetail.noData">
        {{ control.translations.noDataMessage }}
      </div>
      <div v-else class="jsonforms-shadcn-list-with-detail-wrapper">
        <div class="jsonforms-shadcn-list-with-detail-list" role="list">
          <div
            v-for="(_item, index) in items"
            :key="`${control.path}-${dataLength}-${index}`"
            role="listitem"
            :class="[
              styles.listWithDetail.item,
              { 'jsonforms-shadcn-list-with-detail-item-selected': selectedIndex === index },
            ]"
          >
            <button
              type="button"
              class="jsonforms-shadcn-list-with-detail-select"
              :aria-pressed="selectedIndex === index"
              :data-array-item="index"
              @click="select(index)"
            >
              <span class="jsonforms-shadcn-list-with-detail-index">{{ index + 1 }}</span>
              <span :class="styles.listWithDetail.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </button>
            <div class="jsonforms-shadcn-list-with-detail-actions">
              <Button
                v-if="appliedOptions.showSortButtons"
                type="button"
                variant="outline"
                size="icon-xs"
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
                :disabled="removeDisabled"
                :aria-label="control.translations.removeAriaLabel"
                :title="control.translations.removeTooltip"
                @click="remove(index)"
                ><Trash2Icon aria-hidden="true"
              /></Button>
            </div>
          </div>
        </div>

        <div :class="styles.listWithDetail.itemContent">
          <DispatchRenderer
            v-if="selectedIndex !== undefined"
            :schema="itemEditorSchema"
            :uischema="foundUISchema"
            :path="composePaths(control.path, `${selectedIndex}`)"
            :enabled="control.enabled"
            :readonly="control.readonly"
            :renderers="control.renderers"
            :cells="control.cells"
          />
          <strong v-else>{{ control.translations.noSelection }}</strong>
        </div>
      </div>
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
import { computed, ref, watch } from 'vue';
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
const selectedIndex = ref<number>();
watch(dataLength, (length) => {
  if (selectedIndex.value !== undefined && selectedIndex.value >= length) {
    selectedIndex.value = undefined;
  }
});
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
const select = (index: number) => {
  selectedIndex.value = index;
};
const add = () =>
  input.addItem(
    control.value.path,
    createDefaultValue(control.value.schema, control.value.rootSchema),
  )();
const remove = (index: number) => input.removeItems?.(control.value.path, [index])();
const moveUp = (index: number) => input.moveUp?.(control.value.path, index)();
const moveDown = (index: number) => input.moveDown?.(control.value.path, index)();
</script>

<style scoped>
.jsonforms-shadcn-list-with-detail {
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: 0.5rem;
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
.jsonforms-shadcn-list-with-detail-wrapper {
  display: grid;
  grid-template-columns: minmax(15rem, 22rem) minmax(0, 1fr);
  gap: 1rem;
}
.jsonforms-shadcn-list-with-detail-list {
  max-height: 24rem;
  overflow: auto;
  border: 1px solid var(--jsonforms-shadcn-border);
  border-radius: 0.375rem;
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
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: start;
}
.jsonforms-shadcn-list-with-detail-index {
  display: inline-grid;
  place-items: center;
  min-width: 1.75rem;
  height: 1.75rem;
  border-radius: 999px;
  background: var(--jsonforms-shadcn-muted-background);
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
@media (max-width: 700px) {
  .jsonforms-shadcn-list-with-detail-wrapper {
    grid-template-columns: 1fr;
  }
}
</style>
