<template>
  <div v-if="control.visible" ref="mixedRoot" class="jsonforms-antdv-mixed">
    <MixedTypeSelect
      v-if="!showStructuredPanel"
      :id="`${control.id}-input-selector`"
      class="jsonforms-antdv-mixed-selector-field"
      v-bind="selectorProps"
      @change="handleSelectChange"
      @focus="handleFocus"
      :nested="isNestedComplexType"
      @navigate="selectCurrentPath"
      @blur="handleBlur"
    >
      <template v-if="primitiveBranch" #value>
        <DispatchRenderer
          class="jsonforms-antdv-mixed-content"
          :schema="primitiveBranch.schema"
          :uischema="primitiveBranch.uischema"
          :path="primitiveBranch.path"
          :renderers="control.renderers"
          :cells="control.cells"
          :enabled="control.enabled"
          :readonly="control.readonly"
        />
      </template>
    </MixedTypeSelect>

    <MixedConfirmationDialogs
      :id="control.id"
      :scope="mixedRoot"
      :surface="MixedConfirmationDialog"
      :buttons="detailButtons"
      :model="mixed"
    />
    <MixedExpansionPanel
      v-if="showStructuredPanel"
      v-model="expanded"
      :collapsible="collapsible"
      :tree="showTreeView"
    >
      <template #selector>
        <MixedTypeSelect
          :id="structuredSelectorId"
          class="jsonforms-antdv-mixed-selector-field jsonforms-antdv-mixed-structured-selector"
          v-bind="selectorProps"
          @change="handleSelectChange"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </template>
      <MixedTreePanel v-if="showTreeView" :mixed="mixed" :control="control" />
      <DispatchRenderer v-else class="jsonforms-antdv-mixed-content" v-bind="structuredBranch!" />
    </MixedExpansionPanel>

    <DispatchRenderer
      v-else-if="standaloneBranch"
      class="jsonforms-antdv-mixed-content"
      v-bind="standaloneBranch"
    />
  </div>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  MixedConfirmationDialogs,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, useTemplateRef, provide } from 'vue';
import MixedConfirmationDialog from './components/MixedConfirmationDialog.vue';
import { detailButtons } from '../components/rowDetailButtons';
import MixedTreePanel from './components/MixedTreePanel.vue';
import MixedExpansionPanel from './components/MixedExpansionPanel.vue';
import MixedTypeSelect from './components/MixedTypeSelect.vue';
import { IsDynamicPropertyContext, useAntdvControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const mixedRoot = useTemplateRef<HTMLElement>('mixedRoot');

provide(IsDynamicPropertyContext, true);

const { appliedOptions, clearable, handleBlur, handleFocus } = input;
const mixed = useMixedControl({
  ...input,
  mixedRoot,
  schema: () => props.schema,
  clearable: () => clearable.value,
  restrict: () => appliedOptions.value.restrict !== false,
});

const {
  control,
  collapsible,
  expanded,
  canClear,
  selectValue,
  mixedTypeOptions,
  primitiveBranch,
  structuredBranch,
  standaloneBranch,
  showStructuredPanel,
  selectorPresentation,
  handleSelectChange,
  isNestedComplexType,
  selectCurrentPath,
  showTreeView,
} = mixed;

const structuredSelectorId = computed(
  () => `${control.value.id}${showTreeView.value ? '-tree' : ''}-input-selector`,
);
const selectorProps = computed(() => ({
  ...selectorPresentation.value,
  value: selectValue.value,
  items: mixedTypeOptions.value,
  clearable: canClear.value,
  disabled: !control.value.enabled || control.value.readonly,
  invalid: !!control.value.errors,
}));
</script>

<style scoped>
.jsonforms-antdv-mixed {
  display: grid;
  gap: 0.4rem;
  margin-block: 0.75rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-selector-field {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-structured-selector {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 18rem) auto;
  justify-content: start;
  column-gap: 0.75rem;
}

.jsonforms-antdv-mixed-structured-selector > :deep(label) {
  order: 1;
}

.jsonforms-antdv-mixed-structured-selector > :deep(.jsonforms-mixed-type-feedback) {
  grid-column: 1 / -1;
  order: 2;
}

.jsonforms-antdv-mixed-content {
  min-width: 0;
}

.jsonforms-antdv-mixed-selector-field
  :deep(.jsonforms-mixed-type-value > .jsonforms-antdv-control-item) {
  margin-block-end: 0;
}
</style>
