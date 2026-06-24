<template>
  <div v-if="control.visible">
    <combinator-properties
      :schema="control.schema"
      combinatorKeyword="oneOf"
      :path="path"
      :rootSchema="control.rootSchema"
    />

    <Select
      v-if="oneOfRenderInfos"
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :options="oneOfRenderInfos"
      :optionLabel="
        (item: CombinatorSubSchemaRenderInfo) => t(item.label, item.label)
      "
      optionValue="index"
      :disabled="!control.enabled"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :required="control.required"
      :invalid="!!control.errors"
      :model-value="selectedIndex"
      checkmark
      :showClear="control.enabled"
      @update:modelValue="handleSelectChange"
      v-bind="primevueProps('Select')"
      @focus="handleFocus"
      @blur="handleBlur"
    />

    <dispatch-renderer
      v-if="selectedIndex !== undefined && selectedIndex !== null"
      :schema="oneOfRenderInfos[selectedIndex].schema"
      :uischema="oneOfRenderInfos[selectedIndex].uischema"
      :path="control.path"
      :renderers="control.renderers"
      :cells="control.cells"
      :enabled="control.enabled"
    />

    <Dialog
      v-model:visible="dialog"
      modal
      :closable="false"
      :maximizable="false"
    >
      <Card>
        <template #title>
          {{ control.translations.clearDialogTitle }}
        </template>
        <template #content>
          {{ control.translations.clearDialogMessage }}
        </template>
        <template #footer>
          <div :style="dialogFooterStyle">
            <Button
              label="Cancel"
              text
              @click="cancel"
              data-testid="clear-dialog-decline"
            >
              {{ control.translations.clearDialogDecline }}
            </Button>
            <Button
              label="Confirm"
              text
              ref="confirm"
              @click="confirm"
              data-testid="clear-dialog-accept"
            >
              {{ control.translations.clearDialogAccept }}
            </Button>
          </div>
        </template>
      </Card>
    </Dialog>
  </div>
</template>

<script lang="ts">
import {
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  createCombinatorRenderInfos,
  createDefaultValue,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  type RendererProps,
  useJsonFormsOneOfControl,
} from '@jsonforms/vue';
import isEmpty from 'lodash/isEmpty';
import { defineComponent, ref } from 'vue';
import Select from 'primevue/select';
import Dialog from 'primevue/dialog';
import Card from 'primevue/card';
import Button from 'primevue/button';
import { CombinatorProperties } from './components';
import { DisabledIconFocus } from '../controls/directives';
import {
  useCombinatorTranslations,
  useTranslator,
  usePrimeVueControl,
} from '../util';

const controlRenderer = defineComponent({
  name: 'one-of-select-renderer',
  components: {
    DispatchRenderer,
    CombinatorProperties,
    Dialog,
    Card,
    Button,
    Select,
  },
  directives: {
    DisabledIconFocus,
  },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const input = useJsonFormsOneOfControl(props);
    const control = input.control.value;

    const selectedIndex = ref(
      control.indexOfFittingSchema != null &&
        control.indexOfFittingSchema != undefined
        ? control.indexOfFittingSchema
        : !isEmpty(input.control.value.data)
          ? 0
          : null,
    );

    const newSelectedIndex = ref<number | null>(null);
    const dialog = ref(false);
    const t = useTranslator();

    return {
      ...useCombinatorTranslations(usePrimeVueControl(input)),
      selectedIndex,
      dialog,
      newSelectedIndex,
      t,
    };
  },
  computed: {
    dialogFooterStyle(): Record<string, string> {
      return {
        display: 'flex',
        justifyContent: 'flex-end',
      };
    },
    oneOfRenderInfos(): (CombinatorSubSchemaRenderInfo & { index: number })[] {
      const result = createCombinatorRenderInfos(
        this.control.schema.oneOf!,
        this.control.rootSchema,
        'oneOf',
        this.control.uischema,
        this.control.path,
        this.control.uischemas,
      );

      return result.map((info, index) => ({ ...info, index: index }));
    },
  },
  methods: {
    handleSelectChange(selectIndex: number | null): void {
      this.newSelectedIndex = selectIndex;

      if (isEmpty(this.control.data)) {
        this.openNewTab(this.newSelectedIndex);
      } else {
        this.dialog = true;
        this.$nextTick(() => {
          ((this.$refs.confirm as any).$el as HTMLElement).focus();
        });
      }
    },
    confirm(): void {
      this.openNewTab(this.newSelectedIndex);
      this.dialog = false;
    },
    cancel(): void {
      this.dialog = false;
    },
    openNewTab(newIndex: number | null): void {
      this.handleChange(
        this.control.path,
        newIndex != null
          ? createDefaultValue(
              this.oneOfRenderInfos[newIndex].schema,
              this.control.rootSchema,
            )
          : undefined,
      );

      this.selectedIndex = newIndex;
    },
  },
});

export default controlRenderer;
</script>
