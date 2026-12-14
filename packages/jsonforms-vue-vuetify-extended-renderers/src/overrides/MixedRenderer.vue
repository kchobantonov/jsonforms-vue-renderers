<template>
  <div v-if="control.visible" ref="mixedRoot" class="jsonforms-vuetify-mixed">
    <MixedExpansionPanel
      v-if="mixed.showStructuredPanel"
      v-model:expanded="mixed.expanded"
      v-bind="vuetifyProps('v-expansion-panels')"
      :collapsible="mixed.collapsible"
      :control-id="control.id"
      :selector-id="selectorProps.id"
      :label="fieldLabel"
    >
      <template #selector>
        <!-- @vue-generic {string} -->
        <ClearableField
          v-bind="selectorProps"
          data-mixed-type-select
          density="compact"
          @update:model-value="mixed.handleSelectChange"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </template>
      <MixedTreePanel
        v-if="mixed.showTreeView"
        :tree="model"
        :detail="mixed.detail"
        :root-value="control.data"
        :root-schema="control.rootSchema"
        :renderers="control.renderers"
        :cells="control.cells"
      />
      <DispatchRenderer v-else v-bind="branchProps" />
    </MixedExpansionPanel>

    <MixedTypeSelect
      v-else
      v-bind="selectorProps"
      :label="fieldLabel"
      :nested="mixed.isNestedComplexType"
      :errors="control.errors"
      :description="control.description"
      @update:model-value="mixed.handleSelectChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @navigate="mixed.selectCurrentPath"
    >
      <template v-if="mixed.primitiveBranch" #value>
        <DispatchRenderer v-bind="branchProps" :uischema="mixed.primitiveBranch.uischema" />
      </template>
    </MixedTypeSelect>
    <DispatchRenderer v-if="mixed.showSelectedStructure" v-bind="branchProps" />

    <MixedConfirmationDialog
      :open="mixed.needsConfirmation"
      operation="typeChange"
      @confirm="mixed.confirmTypeChange"
      @cancel="mixed.cancelTypeChange"
      @after-leave="mixed.focusSelector"
    />
    <MixedConfirmationDialog
      :open="mixed.needsDeleteConfirmation"
      operation="delete"
      :message="mixed.deleteConfirmationMessage"
      @confirm="mixed.confirmDelete"
      @cancel="mixed.cancelDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { IsDynamicPropertyContext, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { computed, provide, reactive, useTemplateRef } from 'vue';
import { VSelect } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import MixedConfirmationDialog from './MixedConfirmationDialog.vue';
import MixedExpansionPanel from './MixedExpansionPanel.vue';
import MixedTypeSelect from './MixedTypeSelect.vue';
import MixedTreePanel from './MixedTreePanel.vue';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  clearable,
  computedLabel,
  handleChange,
  handleBlur,
  handleFocus,
  vuetifyProps,
} = useVuetifyControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const mixedRoot = useTemplateRef<HTMLElement>('mixedRoot');
provide(IsDynamicPropertyContext, true);

const model = useMixedControl({
  control,
  computedLabel,
  handleChange,
  mixedRoot,
  schema: () => props.schema,
  clearable: () => clearable.value,
  restrict: () => appliedOptions.value.restrict !== false,
});
const mixed = reactive(model);
const fieldLabel = computed(() => (mixed.selectorAccessibility.label ? computedLabel.value : ''));

const selectorProps = computed(() => ({
  ...vuetifyProps('v-select'),
  editor: VSelect,
  id: `${control.value.id}-type`,
  'aria-label': mixed.selectorAccessibility.accessibleLabel,
  'aria-required': control.value.required || undefined,
  'aria-invalid': !!control.value.errors,
  hint: control.value.description,
  persistentHint: appliedOptions.value.showUnfocusedDescription === true,
  items: mixed.mixedTypeOptions,
  itemTitle: 'label',
  modelValue: mixed.selectValue || null,
  disabled: !control.value.enabled,
  readonly: control.value.readonly,
  clearable: mixed.canClear,
  errorMessages: control.value.errors,
}));
const branchProps = computed(() => ({
  schema: mixed.selected?.schema ?? props.schema,
  uischema: mixed.selected?.uischema ?? control.value.uischema,
  path: mixed.selected?.path ?? control.value.path,
  renderers: control.value.renderers,
  cells: control.value.cells,
  enabled: control.value.enabled,
  readonly: control.value.readonly,
}));
</script>

<style scoped>
.jsonforms-vuetify-mixed {
  min-width: 0;
  container-type: inline-size;
}
</style>
