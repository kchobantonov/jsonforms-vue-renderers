<template>
  <Panel
    v-if="control.visible"
    :header="computedLabel"
    :class="styles.listWithDetail.root"
  >
    <Toolbar :class="styles.listWithDetail.toolbar" :style="toolbarStyle">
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
          :class="styles.listWithDetail.addButton"
          :style="addButtonStyle"
          :disabled="isAddDisabled"
          @click="addButtonClick"
          text
          v-tooltip="control.translations.addTooltip"
        />
      </template>
    </Toolbar>

    <div v-if="dataLength === 0" :class="styles.listWithDetail.noData" :style="noDataStyle">
      {{ control.translations.noDataMessage }}
    </div>

    <div v-else :style="listDetailWrapperStyle">
      <div :style="listColumnStyle">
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
              :class="styles.listWithDetail.item"
              :style="listItemStyle(selectedIndex === options.index)"
            >
              <ValidationBadge :errors="childErrors(options.index)" overlap bordered>
                <Avatar :label="String(options.index + 1)" :style="indexAvatarStyle" />
              </ValidationBadge>

              <span
                :class="styles.listWithDetail.itemLabel"
                :style="itemLabelStyle"
                v-tooltip="childLabelForIndex(options.index)"
              >
                {{ childLabelForIndex(options.index) }}
              </span>

              <div :style="itemActionsStyle">
                <Button
                  v-if="appliedOptions.showSortButtons"
                  icon="pi pi-arrow-up"
                  :class="styles.listWithDetail.itemMoveUp"
                  :aria-label="control.translations.upAriaLabel"
                  :disabled="options.index <= 0 || !control.enabled"
                  text
                  @click.stop="moveUpClick($event, options.index)"
                  v-tooltip="control.translations.up"
                />

                <Button
                  v-if="appliedOptions.showSortButtons"
                  icon="pi pi-arrow-down"
                  :class="styles.listWithDetail.itemMoveDown"
                  :aria-label="control.translations.downAriaLabel"
                  :disabled="options.index >= dataLength - 1 || !control.enabled"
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

      <div :class="styles.listWithDetail.itemContent" :style="detailColumnStyle" v-if="selectedIndex !== undefined">
        <dispatch-renderer
          :schema="control.schema"
          :uischema="foundUISchema"
          :path="composePaths(control.path, `${selectedIndex}`)"
          :enabled="control.enabled"
          :renderers="control.renderers"
          :cells="control.cells"
        />
      </div>

      <div :class="styles.listWithDetail.itemContent" :style="detailColumnStyle" v-else>
        <span :style="noSelectionStyle">{{ control.translations.noSelection }}</span>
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
  computed: {
    addButtonStyle(): Record<string, string> {
      return {
        marginInlineStart: '0.5rem',
      };
    },
    detailColumnStyle(): Record<string, string> {
      return {
        flexGrow: '1',
        flexShrink: '0',
        minWidth: '0',
      };
    },
    indexAvatarStyle(): Record<string, string> {
      return {
        marginInlineEnd: '0.5rem',
      };
    },
    itemActionsStyle(): Record<string, string> {
      return {
        alignItems: 'center',
        display: 'flex',
        gap: '0.25rem',
      };
    },
    itemLabelStyle(): Record<string, string> {
      return {
        flex: '1 1 auto',
        minWidth: '0',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      };
    },
    listColumnStyle(): Record<string, string> {
      return {
        flexGrow: '0',
        flexShrink: '1',
      };
    },
    listDetailWrapperStyle(): Record<string, string> {
      return {
        display: 'flex',
        gap: '1rem',
      };
    },
    noDataStyle(): Record<string, string> {
      return {
        fontStyle: 'italic',
        padding: '0.5rem',
      };
    },
    noSelectionStyle(): Record<string, string> {
      return {
        fontWeight: '500',
      };
    },
    toolbarStyle(): Record<string, string> {
      return {
        marginBottom: '0.5rem',
      };
    },
  },
  methods: {
    listItemStyle(selected: boolean): Record<string, string> {
      return {
        alignItems: 'center',
        background: selected ? 'var(--p-highlight-background)' : 'transparent',
        color: selected ? 'var(--p-highlight-color)' : 'inherit',
        display: 'flex',
        justifyContent: 'space-between',
        padding: '0.25rem',
      };
    },
  },
});

export default controlRenderer;
</script>
