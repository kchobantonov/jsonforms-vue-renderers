<template>
  <Card v-if="control.visible" :class="styles.arrayList.root">
    <template #header>
      <div :style="headerStyle">
        <h3 :class="styles.arrayList.label" :style="titleStyle">
          {{ computedLabel }}
        </h3>
        <div :style="toolbarActionsStyle">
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
      <div :style="contentStyle">
        <div :class="styles.arrayList.container" :style="containerStyle">
          <Accordion
            v-if="control.data && control.data.length > 0"
            v-model:value="currentlyExpanded"
            :style="fullWidthStyle"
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
                  :class="`${styles.arrayList.itemContainer}`"
                  :style="fullWidthStyle"
                >
                  <div
                    :style="headerGridStyle"
                  >
                    <div v-if="!hideAvatar" :style="centerStyle">
                      <validation-badge
                        overlap
                        bordered
                        :errors="childErrors(index)"
                      >
                        <Avatar
                          :label="(index + 1).toString()"
                          size="normal"
                          shape="circle"
                          :style="avatarStyle"
                        />
                      </validation-badge>
                    </div>

                    <div
                      :class="`${styles.arrayList.itemLabel}`"
                      :style="itemLabelStyle"
                    >
                      {{ childLabelForIndex(index) }}
                    </div>

                    <div
                      v-if="appliedOptions.showSortButtons"
                      :style="centerStyle"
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
                      :style="centerStyle"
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

                    <div :style="centerStyle">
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
                <div :class="styles.arrayList.itemContent" :style="itemContentStyle">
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
          :style="noDataStyle"
        >
          {{ control.translations.noDataMessage }}
        </div>
      </div>
    </template>

    <template #footer v-if="$slots.actions">
      <div :style="footerStyle">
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
      <h3 :style="dialogTitleStyle">
        {{ control.translations.deleteDialogTitle }}
      </h3>
    </template>

    <div :style="dialogMessageStyle">
      {{ control.translations.deleteDialogMessage }}
    </div>

    <template #footer>
      <div :style="dialogFooterStyle">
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
    avatarStyle(): Record<string, string> {
      return {
        background: 'var(--p-primary-color)',
        color: 'var(--p-primary-contrast-color)',
      };
    },
    centerStyle(): Record<string, string> {
      return {
        alignItems: 'center',
        display: 'flex',
      };
    },
    containerStyle(): Record<string, string> {
      return {
        display: 'flex',
        justifyContent: 'center',
      };
    },
    contentStyle(): Record<string, string> {
      return {
        padding: '0',
      };
    },
    dialogFooterStyle(): Record<string, string> {
      return {
        display: 'flex',
        gap: '0.5rem',
        justifyContent: 'flex-end',
      };
    },
    dialogMessageStyle(): Record<string, string> {
      return {
        paddingBlock: '1rem',
      };
    },
    dialogTitleStyle(): Record<string, string> {
      return {
        fontSize: '1.25rem',
        fontWeight: '500',
        margin: '0',
      };
    },
    footerStyle(): Record<string, string> {
      return {
        paddingBottom: '2rem',
      };
    },
    fullWidthStyle(): Record<string, string> {
      return {
        width: '100%',
      };
    },
    headerGridStyle(): Record<string, string> {
      return {
        alignItems: 'center',
        display: 'grid',
        gap: '0.5rem',
        gridTemplateColumns: `${!this.hideAvatar ? 'auto ' : ''}1fr auto ${
          this.appliedOptions.showSortButtons ? 'auto auto' : ''
        }`,
      };
    },
    headerStyle(): Record<string, string> {
      return {
        alignItems: 'center',
        borderBottom: '1px solid var(--p-content-border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        padding: '1rem',
      };
    },
    itemContentStyle(): Record<string, string> {
      return {
        paddingTop: '1rem',
      };
    },
    itemLabelStyle(): Record<string, string> {
      return {
        maxWidth: '100%',
        minWidth: '0',
        overflow: 'hidden',
        textAlign: 'left',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      };
    },
    noDataStyle(): Record<string, string> {
      return {
        color: 'var(--p-text-muted-color)',
        paddingBlock: '2rem',
        textAlign: 'center',
      };
    },
    titleStyle(): Record<string, string> {
      return {
        fontSize: '1.125rem',
        fontWeight: '500',
        margin: '0',
      };
    },
    toolbarActionsStyle(): Record<string, string> {
      return {
        alignItems: 'center',
        display: 'flex',
        gap: '0.5rem',
      };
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
