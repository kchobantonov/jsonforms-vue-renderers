<template>
  <div v-if="control.visible" ref="mixedRoot" class="jsonforms-shadcn-mixed">
    <MixedTypeSelect
      v-if="!mixed.showStructuredPanel"
      :id="`${control.id}-input-selector`"
      class="jsonforms-shadcn-mixed-selector-field"
      v-bind="selectorProps"
      @change="mixed.handleSelectChange"
      @focus="handleFocus"
      :nested="mixed.isNestedComplexType"
      @navigate="mixed.selectCurrentPath"
      @blur="handleBlur"
    >
      <template v-if="mixed.primitiveBranch" #value>
        <DispatchRenderer
          class="jsonforms-shadcn-mixed-content"
          :schema="mixed.primitiveBranch.schema"
          :uischema="mixed.primitiveBranch.uischema"
          :path="mixed.primitiveBranch.path"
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
      :model="tree"
    />
    <MixedExpansionPanel
      v-if="mixed.showStructuredPanel"
      v-model="mixed.expanded"
      :collapsible="mixed.collapsible"
      :tree="mixed.showTreeView"
    >
      <template #selector>
        <MixedTypeSelect
          :id="structuredSelectorId"
          class="jsonforms-shadcn-mixed-selector-field jsonforms-shadcn-mixed-selector"
          structured
          v-bind="selectorProps"
          @click.stop
          @change="mixed.handleSelectChange"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </template>
      <MixedTreePanel v-if="mixed.showTreeView" :tree="tree" :control="control" />
      <DispatchRenderer
        v-else
        class="jsonforms-shadcn-mixed-content"
        v-bind="mixed.structuredBranch!"
      />
    </MixedExpansionPanel>

    <DispatchRenderer
      v-else-if="mixed.standaloneBranch"
      class="jsonforms-shadcn-mixed-content"
      v-bind="mixed.standaloneBranch"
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
import { computed, reactive, useTemplateRef, provide } from 'vue';
import MixedConfirmationDialog from './components/MixedConfirmationDialog.vue';
import { detailButtons } from '../components/rowDetailButtons';
import MixedExpansionPanel from './components/MixedExpansionPanel.vue';
import MixedTreePanel from './components/MixedTreePanel.vue';
import MixedTypeSelect from './components/MixedTypeSelect.vue';
import { IsDynamicPropertyContext, useShadcnControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const mixedRoot = useTemplateRef<HTMLElement>('mixedRoot');

provide(IsDynamicPropertyContext, true);

const { appliedOptions, clearable, handleBlur, handleFocus } = input;
const tree = useMixedControl({
  ...input,
  mixedRoot,
  schema: () => props.schema,
  clearable: () => clearable.value,
  restrict: () => appliedOptions.value.restrict !== false,
});
const mixed = reactive(tree);
const { control } = tree;

const structuredSelectorId = computed(
  () => `${control.value.id}${mixed.showTreeView ? '-tree' : ''}-input-selector`,
);
const selectorProps = computed(() => ({
  ...mixed.selectorPresentation,
  value: mixed.selectValue,
  items: mixed.mixedTypeOptions,
  clearable: mixed.canClear,
  disabled: !control.value.enabled || control.value.readonly,
  invalid: !!control.value.errors,
}));
</script>
