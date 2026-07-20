<template>
  <div v-if="control.visible" :class="styles.arrayList.root">
    <Toolbar
      :class="styles.arrayList.toolbar"
      v-bind="primevueProps('Toolbar')"
    >
      <template #start>
        <div :class="styles.arrayList.label">{{ computedLabel }}</div>
      </template>

      <template #end>
        <ValidationIcon
          v-if="control.childErrors && control.childErrors.length > 0"
          :errors="control.childErrors"
        />

        <Button
          icon="pi pi-plus"
          text
          :aria-label="control.translations.addAriaLabel"
          :class="styles.arrayList.addButton"
          :disabled="
            !isControlEditable(control) ||
            (appliedOptions.restrict &&
              control.arraySchema?.maxItems !== undefined &&
              dataLength >= control.arraySchema.maxItems)
          "
          @click="addButtonClick"
          v-tooltip="control.translations.addTooltip"
        />
      </template>
    </Toolbar>

    <DataTable
      v-if="dataLength > 0"
      :value="tableData"
      class="jsonforms-primevue-array-table"
      v-bind="primevueProps('DataTable')"
      responsiveLayout="scroll"
    >
      <Column
        v-for="propName in validColumnProps"
        :key="`${control.path}-col-${propName}`"
        :field="propName"
        :header="title(propName)"
      >
        <template #body="slotProps">
          <dispatch-cell
            :schema="resolveCellSchema(propName)"
            :uischema="resolveUiSchema(propName)"
            :path="
              composePaths(
                composePaths(control.path, `${slotProps.index}`),
                propName,
              )
            "
            :enabled="control.enabled"
            :readonly="control.readonly"
            :renderers="control.renderers"
            :cells="control.cells"
          />
        </template>
      </Column>

      <Column
        v-if="isControlEditable(control)"
        :header="''"
        :class="[
          'jsonforms-primevue-array-actions-column',
          {
            'jsonforms-primevue-array-actions-column-sort':
              appliedOptions.showSortButtons,
          },
        ]"
      >
        <template #body="slotProps">
          <div class="jsonforms-primevue-array-actions">
            <Button
              v-if="appliedOptions.showSortButtons"
              icon="pi pi-arrow-up"
              text
              :aria-label="control.translations.upAriaLabel"
              :disabled="slotProps.index <= 0 || !isControlEditable(control)"
              :class="styles.arrayList.itemMoveUp"
              @click="moveUpClick($event, slotProps.index)"
              v-tooltip="control.translations.up"
            />

            <Button
              v-if="appliedOptions.showSortButtons"
              icon="pi pi-arrow-down"
              text
              :aria-label="control.translations.downAriaLabel"
              :disabled="
                slotProps.index >= dataLength - 1 || !isControlEditable(control)
              "
              :class="styles.arrayList.itemMoveDown"
              @click="moveDownClick($event, slotProps.index)"
              v-tooltip="control.translations.down"
            />

            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              :aria-label="control.translations.removeAriaLabel"
              :disabled="
                !isControlEditable(control) ||
                (appliedOptions.restrict &&
                  control.arraySchema?.minItems !== undefined &&
                  dataLength <= control.arraySchema.minItems)
              "
              :class="styles.arrayList.itemDelete"
              @click="removeItemsClick($event, [slotProps.index])"
              v-tooltip="control.translations.removeTooltip"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <div v-else :class="styles.arrayList.noData">
      {{ control.translations.noDataMessage }}
    </div>
  </div>
</template>

<script lang="ts">
import {
  composePaths,
  createDefaultValue,
  Resolve,
  type JsonSchema,
  type ControlElement,
} from '@jsonforms/core';
import {
  DispatchCell,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import startCase from 'lodash/startCase';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Toolbar from 'primevue/toolbar';
import Tooltip from 'primevue/tooltip';
import { defineComponent } from 'vue';
import { ValidationIcon } from '../controls/components/index';
import { isControlEditable, usePrimeVueArrayControl } from '../util';

const controlRenderer = defineComponent({
  name: 'array-control-renderer',
  components: {
    DispatchCell,
    Toolbar,
    Button,
    DataTable,
    Column,
    ValidationIcon,
  },
  directives: {
    Tooltip,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsArrayControl(props);
    return {
      ...usePrimeVueArrayControl(input),
      isControlEditable,
    };
  },
  computed: {
    dataLength(): number {
      return this.control.data ? this.control.data.length : 0;
    },
    // PrimeVue's DataTable expects each row to be an object. Primitive array
    // items (e.g. a string/number array) would otherwise trigger
    // "Invalid prop: type check failed for prop rowData". The cell content is
    // rendered by the dispatch-renderer using the row index, so the wrapper
    // shape is irrelevant — we only need an object per row.
    tableData(): unknown[] {
      return (this.control.data ?? []).map((item: unknown) =>
        item !== null && typeof item === 'object' ? item : { value: item },
      );
    },
    validColumnProps(): string[] {
      if (
        this.control.schema.type === 'object' &&
        typeof this.control.schema.properties === 'object'
      ) {
        return Object.keys(this.control.schema.properties);
      }
      return [''];
    },
  },
  methods: {
    composePaths,
    addButtonClick() {
      this.addItem(
        this.control.path,
        createDefaultValue(this.control.schema, this.control.rootSchema),
      )();
    },
    moveUpClick(event: Event, toMove: number): void {
      event.stopPropagation();
      this.moveUp?.(this.control.path, toMove)();
    },
    moveDownClick(event: Event, toMove: number): void {
      event.stopPropagation();
      this.moveDown?.(this.control.path, toMove)();
    },
    removeItemsClick(event: Event, toDelete: number[]): void {
      event.stopPropagation();
      this.removeItems?.(this.control.path, toDelete)();
    },
    title(prop: string) {
      return this.control.schema.properties?.[prop]?.title ?? startCase(prop);
    },
    resolveUiSchema(propName: string) {
      const scope =
        this.control.schema.properties && propName
          ? `#/properties/${propName}`
          : '#';
      const { cells, ...arrayOptions } = this.control.uischema.options ?? {};
      return {
        ...this.controlWithoutLabel(scope),
        options: {
          ...arrayOptions,
          ...(cells?.[propName] ?? {}),
        },
      };
    },
    resolveCellSchema(propName: string): JsonSchema {
      if (!propName) return this.control.schema;
      return (
        Resolve.schema(
          this.control.schema,
          `#/properties/${propName}`,
          this.control.rootSchema,
        ) ??
        this.control.schema.properties?.[propName] ??
        this.control.schema
      );
    },
    controlWithoutLabel(scope: string): ControlElement {
      return { type: 'Control', scope, label: false };
    },
  },
});

export default controlRenderer;
</script>

<style scoped>
.jsonforms-primevue-array-table {
  width: 100%;
}

:deep(.jsonforms-primevue-array-actions-column) {
  text-align: center;
  width: 50px;
}

:deep(.jsonforms-primevue-array-actions-column-sort) {
  width: 150px;
}

.jsonforms-primevue-array-actions {
  display: flex;
  gap: 0.25rem;
  justify-content: center;
}
</style>
