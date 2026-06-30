<template>
  <Card v-if="control.visible" :class="styles.arrayList.root">
    <template #header>
      <div class="jsonforms-primevue-array-header">
        <h3 :class="[styles.arrayList.label, 'jsonforms-primevue-array-title']">
          {{ computedLabel }}
        </h3>
        <div class="jsonforms-primevue-array-toolbar-actions">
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
      <div class="jsonforms-primevue-array-content">
        <div
          :class="[
            styles.arrayList.container,
            'jsonforms-primevue-array-container',
          ]"
        >
          <Accordion
            v-if="control.data && control.data.length > 0"
            v-model:value="currentlyExpanded"
            class="jsonforms-primevue-array-accordion"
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
                  :class="[
                    `${styles.arrayList.itemContainer}`,
                    'jsonforms-primevue-array-item-container',
                  ]"
                >
                  <div
                    class="jsonforms-primevue-array-item-header"
                    :class="{
                      'jsonforms-primevue-array-item-header-no-avatar':
                        hideAvatar,
                      'jsonforms-primevue-array-item-header-sort':
                        appliedOptions.showSortButtons,
                    }"
                  >
                    <div
                      v-if="!hideAvatar"
                      class="jsonforms-primevue-array-center"
                    >
                      <validation-badge
                        overlap
                        bordered
                        :errors="childErrors(index)"
                      >
                        <Avatar
                          :label="(index + 1).toString()"
                          size="normal"
                          shape="circle"
                          class="jsonforms-primevue-array-avatar"
                        />
                      </validation-badge>
                    </div>

                    <div
                      :class="[
                        `${styles.arrayList.itemLabel}`,
                        'jsonforms-primevue-array-item-label',
                      ]"
                    >
                      {{ childLabelForIndex(index) }}
                    </div>

                    <div
                      v-if="appliedOptions.showSortButtons"
                      class="jsonforms-primevue-array-center"
                    >
                      <Button
                        icon="pi pi-arrow-up"
                        severity="secondary"
                        text
                        size="small"
                        :aria-label="control.translations.upAriaLabel"
                        :disabled="index <= 0 || !isControlEditable(control)"
                        :class="styles.arrayList.itemMoveUp"
                        @click="moveUpClick($event, index)"
                        v-tooltip.bottom="control.translations.up"
                      />
                    </div>

                    <div
                      v-if="appliedOptions.showSortButtons"
                      class="jsonforms-primevue-array-center"
                    >
                      <Button
                        icon="pi pi-arrow-down"
                        severity="secondary"
                        text
                        size="small"
                        :aria-label="control.translations.downAriaLabel"
                        :disabled="
                          index >= dataLength - 1 || !isControlEditable(control)
                        "
                        :class="styles.arrayList.itemMoveDown"
                        @click="moveDownClick($event, index)"
                        v-tooltip.bottom="control.translations.down"
                      />
                    </div>

                    <div class="jsonforms-primevue-array-center">
                      <Button
                        icon="pi pi-trash"
                        severity="danger"
                        text
                        size="small"
                        :aria-label="control.translations.removeAriaLabel"
                        :class="styles.arrayList.itemDelete"
                        :disabled="
                          !isControlEditable(control) ||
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
                <div
                  :class="[
                    styles.arrayList.itemContent,
                    'jsonforms-primevue-array-item-content',
                  ]"
                >
                  <dispatch-renderer
                    :schema="control.schema"
                    :uischema="foundUISchema"
                    :path="composePaths(control.path, `${index}`)"
                    :enabled="control.enabled"
                    :readonly="control.readonly"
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
          :class="[styles.arrayList.noData, 'jsonforms-primevue-array-no-data']"
        >
          {{ control.translations.noDataMessage }}
        </div>
      </div>
    </template>

    <template #footer v-if="$slots.actions">
      <div class="jsonforms-primevue-array-footer">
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
    class="jsonforms-primevue-array-delete-dialog"
    :closable="true"
    append-to="self"
    @keydown.esc="suggestToDelete = null"
  >
    <template #header>
      <h3 class="jsonforms-primevue-array-dialog-title">
        {{ control.translations.deleteDialogTitle }}
      </h3>
    </template>

    <div class="jsonforms-primevue-array-dialog-message">
      {{ control.translations.deleteDialogMessage }}
    </div>

    <template #footer>
      <div class="jsonforms-primevue-array-dialog-footer">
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
import {
  isControlEditable,
  useNested,
  usePrimeVueArrayControl,
} from '../util';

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
      isControlEditable,
      currentlyExpanded,
      expansionPanelsProps,
      suggestToDelete,
      showDeleteDialog,
    };
  },
  computed: {
    addDisabled(): boolean {
      return (
        !isControlEditable(this.control) ||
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
.jsonforms-primevue-array-header {
  align-items: center;
  border-bottom: 1px solid var(--p-content-border-color);
  display: flex;
  justify-content: space-between;
  padding: 1rem;
}

.jsonforms-primevue-array-title {
  font-size: 1.125rem;
  font-weight: 500;
  margin: 0;
}

.jsonforms-primevue-array-toolbar-actions {
  align-items: center;
  display: flex;
  gap: 0.5rem;
}

.jsonforms-primevue-array-content {
  padding: 0;
}

.jsonforms-primevue-array-container {
  display: flex;
  justify-content: center;
}

.jsonforms-primevue-array-accordion,
.jsonforms-primevue-array-item-container {
  width: 100%;
}

.jsonforms-primevue-array-item-header {
  align-items: center;
  display: grid;
  gap: 0.5rem;
  grid-template-columns: auto 1fr auto;
}

.jsonforms-primevue-array-item-header-sort {
  grid-template-columns: auto 1fr auto auto auto;
}

.jsonforms-primevue-array-item-header-no-avatar {
  grid-template-columns: 1fr auto;
}

.jsonforms-primevue-array-item-header-no-avatar.jsonforms-primevue-array-item-header-sort {
  grid-template-columns: 1fr auto auto auto;
}

.jsonforms-primevue-array-center {
  align-items: center;
  display: flex;
}

.jsonforms-primevue-array-avatar {
  background: var(--p-primary-color);
  color: var(--p-primary-contrast-color);
}

.jsonforms-primevue-array-item-label {
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jsonforms-primevue-array-item-content {
  padding-top: 1rem;
}

.jsonforms-primevue-array-no-data {
  color: var(--p-text-muted-color);
  padding-block: 2rem;
  text-align: center;
}

.jsonforms-primevue-array-footer {
  padding-bottom: 2rem;
}

.jsonforms-primevue-array-delete-dialog {
  width: 600px;
}

.jsonforms-primevue-array-dialog-title {
  font-size: 1.25rem;
  font-weight: 500;
  margin: 0;
}

.jsonforms-primevue-array-dialog-message {
  padding-block: 1rem;
}

.jsonforms-primevue-array-dialog-footer {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

:deep(.p-accordion-panel-header) {
  padding: 0;
}

:deep(.p-accordion-panel-content) {
  padding-top: 1rem;
}
</style>
