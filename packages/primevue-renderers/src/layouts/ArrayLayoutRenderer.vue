<template>
  <Card v-if="control.visible" :class="styles.arrayList.root">
    <template #header>
      <div class="flex items-center justify-between p-4 border-b">
        <h3 class="text-lg font-medium" :class="styles.arrayList.label">
          {{ computedLabel }}
        </h3>
        <div class="flex items-center gap-2">
          <validation-icon
            v-if="
              control.childErrors.length > 0 &&
              !appliedOptions.hideArraySummaryValidation
            "
            :errors="control.childErrors"
            :class="styles.arrayList.validationIcon"
          />
          <slot
            name="toolbar-elements"
            :addClass="styles.arrayList.addButton"
            :addDisabled="addDisabled"
            :addClick="addButtonClick"
            :control="control"
            :appliedOptions="appliedOptions"
            :styles="styles"
          >
            <Button
              icon="pi pi-plus"
              severity="secondary"
              text
              size="small"
              :aria-label="control.translations.addAriaLabel"
              :class="styles.arrayList.addButton"
              :disabled="addDisabled"
              @click="addButtonClick"
              v-tooltip.bottom="control.translations.addTooltip"
            />
          </slot>
        </div>
      </div>
    </template>

    <template #content>
      <div class="p-0">
        <div class="flex justify-center" :class="styles.arrayList.container">
          <Accordion
            v-if="control.data && control.data.length > 0"
            v-model:value="currentlyExpanded"
            class="w-full"
            v-bind="expansionPanelsProps"
          >
            <AccordionPanel
              v-for="(_element, index) in control.data"
              :key="`${control.path}-${control.data.length}-${index}`"
              :value="index"
              :class="styles.arrayList.item"
            >
              <AccordionHeader>
                <div
                  class="w-full"
                  :class="`${styles.arrayList.itemContainer}`"
                >
                  <div
                    class="grid items-center gap-2"
                    :style="`grid-template-columns: ${
                      !hideAvatar ? 'auto' : ''
                    } 1fr auto ${
                      appliedOptions.showSortButtons ? 'auto auto' : ''
                    }`"
                  >
                    <div v-if="!hideAvatar" class="flex items-center">
                      <validation-badge
                        overlap
                        bordered
                        :errors="childErrors(index)"
                      >
                        <Avatar
                          :label="(index + 1).toString()"
                          size="normal"
                          shape="circle"
                          class="bg-blue-500 text-white"
                        />
                      </validation-badge>
                    </div>

                    <div
                      class="truncate text-left"
                      :class="`${styles.arrayList.itemLabel}`"
                    >
                      {{ childLabelForIndex(index) }}
                    </div>

                    <div
                      v-if="appliedOptions.showSortButtons"
                      class="flex items-center"
                    >
                      <Button
                        icon="pi pi-arrow-up"
                        severity="secondary"
                        text
                        size="small"
                        :aria-label="control.translations.upAriaLabel"
                        :disabled="index <= 0 || !control.enabled"
                        :class="styles.arrayList.itemMoveUp"
                        @click="moveUpClick($event, index)"
                        v-tooltip.bottom="control.translations.up"
                      />
                    </div>

                    <div
                      v-if="appliedOptions.showSortButtons"
                      class="flex items-center"
                    >
                      <Button
                        icon="pi pi-arrow-down"
                        severity="secondary"
                        text
                        size="small"
                        :aria-label="control.translations.downAriaLabel"
                        :disabled="index >= dataLength - 1 || !control.enabled"
                        :class="styles.arrayList.itemMoveDown"
                        @click="moveDownClick($event, index)"
                        v-tooltip.bottom="control.translations.down"
                      />
                    </div>

                    <div class="flex items-center">
                      <Button
                        icon="pi pi-trash"
                        severity="danger"
                        text
                        size="small"
                        :aria-label="control.translations.removeAriaLabel"
                        :class="styles.arrayList.itemDelete"
                        :disabled="
                          !control.enabled ||
                          (appliedOptions.restrict &&
                            control.arraySchema !== undefined &&
                            control.arraySchema.minItems !== undefined &&
                            dataLength <= control.arraySchema.minItems)
                        "
                        @click.stop="suggestToDelete = index"
                        v-tooltip.bottom="control.translations.removeTooltip"
                      />
                    </div>
                  </div>
                </div>
              </AccordionHeader>

              <AccordionContent>
                <div :class="styles.arrayList.itemContent" class="pt-4">
                  <dispatch-renderer
                    :schema="control.schema"
                    :uischema="foundUISchema"
                    :path="composePaths(control.path, `${index}`)"
                    :enabled="control.enabled"
                    :renderers="control.renderers"
                    :cells="control.cells"
                  />
                </div>
              </AccordionContent>
            </AccordionPanel>
          </Accordion>
        </div>

        <div
          v-if="dataLength === 0"
          :class="styles.arrayList.noData"
          class="text-center py-8 text-gray-500"
        >
          {{ control.translations.noDataMessage }}
        </div>
      </div>
    </template>

    <template #footer v-if="$slots.actions">
      <div class="pb-8">
        <slot
          name="actions"
          :addClass="styles.arrayList.addButton"
          :addDisabled="addDisabled"
          :addClick="addButtonClick"
          :control="control"
          :appliedOptions="appliedOptions"
          :styles="styles"
        />
      </div>
    </template>
  </Card>

  <Dialog
    v-model:visible="showDeleteDialog"
    modal
    :style="{ width: '600px' }"
    :closable="true"
    @keydown.esc="suggestToDelete = null"
  >
    <template #header>
      <h3 class="text-xl font-medium">
        {{ control.translations.deleteDialogTitle }}
      </h3>
    </template>

    <div class="py-4">
      {{ control.translations.deleteDialogMessage }}
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          :label="control.translations.deleteDialogDecline"
          severity="secondary"
          text
          @click="suggestToDelete = null"
        />
        <Button
          :label="control.translations.deleteDialogAccept"
          severity="danger"
          @click="
            removeItemsClick(
              suggestToDelete === null ? null : [suggestToDelete],
            );
            suggestToDelete = null;
          "
          ref="confirm"
        />
      </div>
    </template>
  </Dialog>
</template>

<script lang="ts">
import {
  composePaths,
  createDefaultValue,
  findUISchema,
  getControlPath,
  type ControlElement,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import merge from 'lodash/merge';
import Accordion from 'primevue/accordion';
import AccordionContent from 'primevue/accordioncontent';
import AccordionHeader from 'primevue/accordionheader';
import AccordionPanel from 'primevue/accordionpanel';
import Avatar from 'primevue/avatar';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Dialog from 'primevue/dialog';
import Tooltip from 'primevue/tooltip';
import { computed, defineComponent, ref } from 'vue';
import { ValidationBadge, ValidationIcon } from '../controls/components/index';
import { useNested, usePrimeVueArrayControl } from '../util';

const controlRenderer = defineComponent({
  name: 'array-layout-renderer',
  components: {
    DispatchRenderer,
    Card,
    Button,
    Dialog,
    Accordion,
    AccordionPanel,
    AccordionHeader,
    AccordionContent,
    Avatar,
    ValidationIcon,
    ValidationBadge,
  },
  directives: {
    Tooltip,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const control = usePrimeVueArrayControl(useJsonFormsArrayControl(props));
    const currentlyExpanded = ref<number | number[]>(
      control.appliedOptions.value.initCollapsed ? [] : [0],
    );
    const expansionPanelsProps = computed(() =>
      merge(
        {
          expandIcon: 'pi pi-chevron-down',
          collapseIcon: 'pi pi-chevron-up',
        },
        // Remove vuetify-specific props or adapt them
        {},
      ),
    );
    const suggestToDelete = ref<null | number>(null);

    // Computed property for dialog visibility
    const showDeleteDialog = computed({
      get: () => suggestToDelete.value !== null,
      set: (value: boolean) => {
        if (!value) {
          suggestToDelete.value = null;
        }
      },
    });

    // indicate to our child renderers that we are increasing the "nested" level
    useNested('array');

    return {
      ...control,
      currentlyExpanded,
      expansionPanelsProps,
      suggestToDelete,
      showDeleteDialog,
    };
  },
  computed: {
    addDisabled(): boolean {
      return (
        !this.control.enabled ||
        (this.appliedOptions.restrict &&
          this.control.arraySchema !== undefined &&
          this.control.arraySchema.maxItems !== undefined &&
          this.dataLength >= this.control.arraySchema.maxItems)
      );
    },
    dataLength(): number {
      return this.control.data ? this.control.data.length : 0;
    },
    foundUISchema(): UISchemaElement {
      return findUISchema(
        this.control.uischemas,
        this.control.schema,
        this.control.uischema.scope,
        this.control.path,
        undefined,
        this.control.uischema,
        this.control.rootSchema,
      );
    },
    hideAvatar(): boolean {
      return !!this.appliedOptions.hideAvatar;
    },
  },
  methods: {
    composePaths,
    createDefaultValue,
    addButtonClick() {
      this.addItem(
        this.control.path,
        createDefaultValue(this.control.schema, this.control.rootSchema),
      )();
      if (!this.appliedOptions.collapseNewItems && this.control.data?.length) {
        this.currentlyExpanded = [this.dataLength - 1];
      }
    },
    moveUpClick(event: Event, toMove: number): void {
      event.stopPropagation();
      this.moveUp?.(this.control.path, toMove)();
    },
    moveDownClick(event: Event, toMove: number): void {
      event.stopPropagation();
      this.moveDown?.(this.control.path, toMove)();
    },
    removeItemsClick(toDelete: number[] | null): void {
      if (toDelete !== null) {
        this.removeItems?.(this.control.path, toDelete)();
      }
    },
    childErrors(index: number): ErrorObject[] {
      return this.control.childErrors.filter((e) => {
        const errorDataPath = getControlPath(e);
        return errorDataPath.startsWith(
          this.composePaths(this.control.path, `${index}`),
        );
      });
    },
  },
});

export default controlRenderer;
</script>

<style scoped>
/* Custom styles for PrimeVue components if needed */
:deep(.p-accordion-panel-header) {
  padding: 0;
}

:deep(.p-accordion-panel-content) {
  padding-top: 1rem;
}
</style>
