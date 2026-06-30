<template>
  <Panel v-if="control.visible" :class="styles.listWithDetail.root">
    <Toolbar
      :class="[
        styles.listWithDetail.toolbar,
        'jsonforms-primevue-list-with-detail-toolbar',
      ]"
    >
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
          :class="[
            styles.listWithDetail.addButton,
            'jsonforms-primevue-list-with-detail-add',
          ]"
          :disabled="isAddDisabled"
          @click="addButtonClick"
          text
          v-tooltip="control.translations.addTooltip"
        />
      </template>
    </Toolbar>

    <div
      v-if="dataLength === 0"
      :class="[
        styles.listWithDetail.noData,
        'jsonforms-primevue-list-with-detail-no-data',
      ]"
    >
      {{ control.translations.noDataMessage }}
    </div>

    <div v-else class="jsonforms-primevue-list-with-detail-wrapper">
      <div class="jsonforms-primevue-list-with-detail-list-column">
        <VirtualScroller
          :items="control.data"
          :item-size="64"
          class="jsonforms-primevue-list-with-detail-scroller"
          :class="{
            'jsonforms-primevue-list-with-detail-scroller-sort':
              appliedOptions.showSortButtons,
          }"
        >
          <template #item="{ item, options }">
            <div
              role="button"
              tabindex="0"
              :class="[
                styles.listWithDetail.item,
                'jsonforms-primevue-list-with-detail-item',
                {
                  'jsonforms-primevue-list-with-detail-item-selected':
                    selectedIndex === options.index,
                },
              ]"
              @click="selectItem(options.index)"
            >
              <ValidationBadge :errors="childErrors(options.index)" overlap bordered>
                <Avatar
                  :label="String(options.index + 1)"
                  class="jsonforms-primevue-list-with-detail-avatar"
                />
              </ValidationBadge>

              <span
                :class="[
                  styles.listWithDetail.itemLabel,
                  'jsonforms-primevue-list-with-detail-item-label',
                ]"
                v-tooltip="childLabelForIndex(options.index)"
              >
                {{ childLabelForIndex(options.index) }}
              </span>

              <div class="jsonforms-primevue-list-with-detail-actions">
                <Button
                  v-if="appliedOptions.showSortButtons"
                  icon="pi pi-arrow-up"
                  :class="styles.listWithDetail.itemMoveUp"
                  :aria-label="control.translations.upAriaLabel"
                  :disabled="options.index <= 0 || !isControlEditable(control)"
                  text
                  @click.stop="moveUpClick($event, options.index)"
                  v-tooltip="control.translations.up"
                />

                <Button
                  v-if="appliedOptions.showSortButtons"
                  icon="pi pi-arrow-down"
                  :class="styles.listWithDetail.itemMoveDown"
                  :aria-label="control.translations.downAriaLabel"
                  :disabled="
                    options.index >= dataLength - 1 ||
                    !isControlEditable(control)
                  "
                  text
                  @click.stop="moveDownClick($event, options.index)"
                  v-tooltip="control.translations.down"
                />

                <Button
                  icon="pi pi-trash"
                  :class="styles.listWithDetail.itemDelete"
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

      <div
        :class="[
          styles.listWithDetail.itemContent,
          'jsonforms-primevue-list-with-detail-detail-column',
        ]"
        v-if="selectedIndex !== undefined"
      >
        <dispatch-renderer
          :schema="control.schema"
          :uischema="foundUISchema"
          :path="composePaths(control.path, `${selectedIndex}`)"
          :enabled="control.enabled"
          :readonly="control.readonly"
          :renderers="control.renderers"
          :cells="control.cells"
        />
      </div>

      <div
        :class="[
          styles.listWithDetail.itemContent,
          'jsonforms-primevue-list-with-detail-detail-column',
        ]"
        v-else
      >
        <span class="jsonforms-primevue-list-with-detail-no-selection">{{
          control.translations.noSelection
        }}</span>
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
import { defineComponent, ref, computed, watch } from 'vue';
import VirtualScroller from 'primevue/virtualscroller';
import Panel from 'primevue/panel';
import Toolbar from 'primevue/toolbar';
import Button from 'primevue/button';
import Avatar from 'primevue/avatar';
import Tooltip from 'primevue/tooltip';
import { ValidationBadge, ValidationIcon } from '../controls/components';
import { isControlEditable, usePrimeVueArrayControl } from '../util';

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
    const input = usePrimeVueArrayControl(useJsonFormsArrayControl(props));

    const { control, appliedOptions, addItem, removeItems, moveUp, moveDown } =
      input;

    const dataLength = computed(() =>
      control.value.data ? control.value.data.length : 0,
    );

    const selectedIndex = ref<number | undefined>(undefined);

    const selectItem = (index: number) => {
      if (
        index < 0 ||
        index >= dataLength.value ||
        selectedIndex.value === index
      ) {
        return;
      }

      selectedIndex.value = index;
    };

    watch(dataLength, (length) => {
      if (selectedIndex.value !== undefined && selectedIndex.value >= length) {
        selectedIndex.value = undefined;
      }
    });

    const foundUISchema = computed<UISchemaElement>(() =>
      findUISchema(
        control.value.uischemas,
        control.value.schema,
        control.value.uischema.scope,
        control.value.path,
        undefined,
        control.value.uischema,
        control.value.rootSchema,
      ),
    );

    const isAddDisabled = computed(() => {
      return (
        !isControlEditable(control.value) ||
        (appliedOptions.value.restrict &&
          control.value.arraySchema?.maxItems !== undefined &&
          dataLength.value >= control.value.arraySchema.maxItems)
      );
    });

    const isRemoveDisabled = computed(() => {
      return (
        !isControlEditable(control.value) ||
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
      isControlEditable,
      selectedIndex,
      dataLength,
      foundUISchema,
      isAddDisabled,
      isRemoveDisabled,
      childErrors,
      selectItem,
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
.jsonforms-primevue-list-with-detail-toolbar {
  margin-bottom: 0.5rem;
}

.jsonforms-primevue-list-with-detail-add {
  margin-inline-start: 0.5rem;
}

.jsonforms-primevue-list-with-detail-no-data {
  font-style: italic;
  padding: 0.5rem;
}

.jsonforms-primevue-list-with-detail-wrapper {
  display: flex;
  gap: 1rem;
}

.jsonforms-primevue-list-with-detail-list-column {
  flex-grow: 0;
  flex-shrink: 1;
}

.jsonforms-primevue-list-with-detail-scroller {
  max-height: 384px;
  max-width: 350px;
  min-height: 256px;
  min-width: 250px;
}

.jsonforms-primevue-list-with-detail-scroller-sort {
  min-width: 350px;
}

.jsonforms-primevue-list-with-detail-item {
  align-items: center;
  background: transparent;
  display: flex;
  justify-content: space-between;
  padding: 0.25rem;
}

.jsonforms-primevue-list-with-detail-item-selected {
  background: var(--p-highlight-background);
  color: var(--p-highlight-color);
}

.jsonforms-primevue-list-with-detail-avatar {
  margin-inline-end: 0.5rem;
}

.jsonforms-primevue-list-with-detail-item-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jsonforms-primevue-list-with-detail-actions {
  align-items: center;
  display: flex;
  gap: 0.25rem;
}

.jsonforms-primevue-list-with-detail-detail-column {
  flex-grow: 1;
  flex-shrink: 0;
  min-width: 0;
}

.jsonforms-primevue-list-with-detail-no-selection {
  font-weight: 500;
}
</style>
