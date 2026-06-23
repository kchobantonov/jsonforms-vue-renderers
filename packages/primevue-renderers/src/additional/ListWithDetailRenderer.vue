<template>
  <Panel
    v-if="control.visible"
    :header="computedLabel"
    :class="styles.listWithDetail.root"
  >
    <Toolbar class="toolbar">
      <template #start>
        <span>{{ computedLabel }}</span>
        <ValidationIcon
          v-if="control.childErrors.length > 0"
          :errors="control.childErrors"
        />
      </template>

      <template #end>
        <Button
          icon="pi pi-plus"
          :aria-label="control.translations.addAriaLabel"
          class="add-button"
          :disabled="isAddDisabled"
          @click="addButtonClick"
          text
          v-tooltip="control.translations.addTooltip"
        />
      </template>
    </Toolbar>

    <div v-if="dataLength === 0" class="no-data">
      {{ control.translations.noDataMessage }}
    </div>

    <div v-else class="list-detail-wrapper">
      <div class="list-column">
        <VirtualScroller
          :items="control.data"
          :item-size="64"
          :style="{
            minHeight: '256px',
            maxHeight: '384px',
            minWidth: appliedOptions.showSortButtons ? '350px' : '250px',
            maxWidth: '350px',
          }"
          v-model:selected-item="selectedIndex"
        >
          <template #item="{ item, options }">
            <div
              class="list-item"
              :class="{ selected: selectedIndex === options.index }"
            >
              <ValidationBadge :errors="childErrors(options.index)" overlap bordered>
                <Avatar :label="String(options.index + 1)" class="index-avatar" />
              </ValidationBadge>

              <span class="item-label" v-tooltip="childLabelForIndex(options.index)">
                {{ childLabelForIndex(options.index) }}
              </span>

              <div class="item-actions">
                <Button
                  v-if="appliedOptions.showSortButtons"
                  icon="pi pi-arrow-up"
                  class="move-up"
                  :aria-label="control.translations.upAriaLabel"
                  :disabled="options.index <= 0 || !control.enabled"
                  text
                  @click.stop="moveUpClick($event, options.index)"
                  v-tooltip="control.translations.up"
                />

                <Button
                  v-if="appliedOptions.showSortButtons"
                  icon="pi pi-arrow-down"
                  class="move-down"
                  :aria-label="control.translations.downAriaLabel"
                  :disabled="options.index >= dataLength - 1 || !control.enabled"
                  text
                  @click.stop="moveDownClick($event, options.index)"
                  v-tooltip="control.translations.down"
                />

                <Button
                  icon="pi pi-trash"
                  class="delete-item"
                  :aria-label="control.translations.removeAriaLabel"
                  :disabled="isRemoveDisabled"
                  text
                  @click.stop="removeItemsClick($event, [options.index])"
                  v-tooltip="control.translations.removeTooltip"
                />
              </div>
            </div>
          </template>
        </VirtualScroller>
      </div>

      <div class="detail-column" v-if="selectedIndex !== undefined">
        <dispatch-renderer
          :schema="control.schema"
          :uischema="foundUISchema"
          :path="composePaths(control.path, `${selectedIndex}`)"
          :enabled="control.enabled"
          :renderers="control.renderers"
          :cells="control.cells"
        />
      </div>

      <div class="detail-column" v-else>
        <span class="no-selection">{{ control.translations.noSelection }}</span>
      </div>
    </div>
  </Panel>
</template>

<script lang="ts">
import {
  composePaths,
  createDefaultValue,
  findUISchema,
  type ControlElement,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent, ref, computed } from 'vue';
import VirtualScroller from 'primevue/virtualscroller';
import Panel from 'primevue/panel';
import Toolbar from 'primevue/toolbar';
import Button from 'primevue/button';
import Avatar from 'primevue/avatar';
import Tooltip from 'primevue/tooltip';
import { ValidationBadge, ValidationIcon } from '../controls/components';
import { usePrimeVueArrayControl } from '../util';

const controlRenderer = defineComponent({
  name: 'list-with-detail-renderer',
  components: {
    DispatchRenderer,
    Panel,
    Toolbar,
    VirtualScroller,
    Button,
    Avatar,
    ValidationBadge,
    ValidationIcon,
  },
  directives: {
    Tooltip,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const selectedIndex = ref<number | undefined>(undefined);
    const input = usePrimeVueArrayControl(useJsonFormsArrayControl(props));

    const { control, appliedOptions, addItem, removeItems, moveUp, moveDown } =
      input;

    const dataLength = computed(() =>
      control.value.data ? control.value.data.length : 0,
    );

    const foundUISchema = computed<UISchemaElement>(() =>
      findUISchema(
        control.value.uischemas,
        control.value.schema,
        control.value.uischema.scope,
        control.value.path,
        undefined,
        control.value.uischema,
      ),
    );

    const isAddDisabled = computed(() => {
      return (
        !control.value.enabled ||
        (appliedOptions.value.restrict &&
          control.value.arraySchema?.maxItems !== undefined &&
          dataLength.value >= control.value.arraySchema.maxItems)
      );
    });

    const isRemoveDisabled = computed(() => {
      return (
        !control.value.enabled ||
        (appliedOptions.value.restrict &&
          control.value.arraySchema?.minItems !== undefined &&
          dataLength.value <= control.value.arraySchema.minItems)
      );
    });

    const childErrors = (index: number) =>
      control.value.childErrors.filter((e) =>
        e.instancePath.startsWith(composePaths(control.value.path, `${index}`)),
      );

    const addButtonClick = () =>
      addItem(
        control.value.path,
        createDefaultValue(control.value.schema, control.value.rootSchema),
      )();

    const moveUpClick = (event: Event, index: number) => {
      event.stopPropagation();
      moveUp?.(control.value.path, index)();
    };

    const moveDownClick = (event: Event, index: number) => {
      event.stopPropagation();
      moveDown?.(control.value.path, index)();
    };

    const removeItemsClick = (event: Event, indices: number[]) => {
      event.stopPropagation();
      removeItems?.(control.value.path, indices)();
    };

    return {
      ...input,
      selectedIndex,
      dataLength,
      foundUISchema,
      isAddDisabled,
      isRemoveDisabled,
      childErrors,
      addButtonClick,
      moveUpClick,
      moveDownClick,
      removeItemsClick,
      composePaths,
      createDefaultValue,
    };
  },
});

export default controlRenderer;
</script>

<style scoped>
.list-detail-wrapper {
  display: flex;
  gap: 16px;
}
.list-column {
  flex-shrink: 1;
  flex-grow: 0;
}
.detail-column {
  flex-grow: 1;
  flex-shrink: 0;
}
.list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px;
}
.item-actions {
  display: flex;
  gap: 4px;
  align-items: center;
}
.index-avatar {
  margin-right: 8px;
}
.no-selection {
  font-weight: 500;
}
.no-data {
  padding: 8px;
  font-style: italic;
}
.toolbar {
  margin-bottom: 8px;
}
.add-button {
  margin-left: 8px;
}
</style>
