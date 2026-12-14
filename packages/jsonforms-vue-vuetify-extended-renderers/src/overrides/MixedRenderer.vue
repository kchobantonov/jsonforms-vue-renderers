<template>
  <div v-if="control.visible" class="jsonforms-vuetify-mixed">
    <div class="jsonforms-vuetify-mixed-fields">
      <VSelect
        :id="`${control.id}-type`"
        v-bind="vuetifyProps('v-select')"
        :label="computedLabel"
        :items="items"
        :model-value="selectedType"
        :disabled="!control.enabled"
        :readonly="control.readonly"
        :clearable="showClear"
        :error-messages="control.errors"
        @update:model-value="selectType"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <VBtn v-if="isNestedComplexType" variant="text" @click="selectCurrentPath">
        {{ t('mixed.viewInTree', 'View in tree') }}
      </VBtn>
      <DispatchRenderer
        v-else-if="primitiveBranch"
        :schema="primitiveBranch.schema"
        :uischema="primitiveBranch.uischema"
        :path="primitiveBranch.path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>
    <MixedTypeConfirmation
      v-if="needsConfirmation"
      :id="`${control.id}-type-confirmation`"
      @confirm="confirmTypeChange"
      @cancel="cancelTypeChange"
    />

    <VBtn
      v-if="showCollapseAction"
      :aria-controls="workspaceId"
      :aria-expanded="expanded"
      variant="text"
      size="small"
      @click="expanded = !expanded"
    >
      {{ collapseLabel }}
    </VBtn>
    <MixedTreePanel
      v-if="showTreeView"
      :id="workspaceId"
      :hidden="!expanded"
      :tree="tree"
      :detail="detail"
      :root-value="control.data"
      :root-schema="control.rootSchema"
      :renderers="control.renderers"
      :cells="control.cells"
    />
    <div v-else-if="nestedBranch" :id="workspaceId" :hidden="!expanded">
      <DispatchRenderer
        :schema="nestedBranch.schema"
        :uischema="nestedBranch.uischema"
        :path="nestedBranch.path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>

    <VDialog
      :model-value="needsDeleteConfirmation"
      :aria-label="t('confirm.delete.title', 'Delete value?')"
      max-width="28rem"
      @update:model-value="onDeleteDialogVisibility"
    >
      <VCard :title="t('confirm.delete.title', 'Delete value?')">
        <VCardText>{{ t('confirm.delete.message', 'Delete the selected value?') }}</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn @click="cancelDelete">{{ t('confirm.decline', 'Cancel') }}</VBtn>
          <VBtn color="error" @click="confirmDelete">{{ t('confirm.accept', 'Confirm') }}</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </div>
</template>

<script setup lang="ts">
import { MixedTypeConfirmation } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  createMixedRenderInfos,
  mixedTreeDetail,
  useMixedFrame,
  useMixedSelection,
  useMixedTree,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { IsDynamicPropertyContext, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { computed, provide } from 'vue';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VDialog,
  VSelect,
  VSpacer,
} from 'vuetify/components';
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
const jsonforms = useJsonForms();
const t = useTranslator();
provide(IsDynamicPropertyContext, true);

const { collapsible, expanded, openForTypeChange } = useMixedFrame(control);
const workspaceId = computed(() => `${control.value.id}-mixed-workspace`);
const branches = computed(() =>
  createMixedRenderInfos(
    props.schema,
    control.value.schema,
    control.value.rootSchema,
    control.value.uischema,
    control.value.path,
    jsonforms.uischemas ?? [],
  ),
);
const items = computed(() =>
  branches.value.map(({ label }) => ({ title: t.value(label, label), value: label })),
);
const {
  valueType,
  selected,
  canClear,
  needsConfirmation,
  selectType,
  confirmTypeChange,
  cancelTypeChange,
} = useMixedSelection({
  control,
  branches,
  clearable: () => clearable.value,
  formData: () => jsonforms.core?.data,
  handleChange,
  onChange: openForTypeChange,
});
const resolvedSchema = computed(() => selected.value?.resolvedSchema);
const isComplex = computed(() => valueType.value === 'array' || valueType.value === 'object');
const tree = useMixedTree({
  control,
  computedLabel,
  resolvedSchema,
  valueType,
  handleChange,
  restrict: () => appliedOptions.value.restrict !== false,
  validator: () => jsonforms.core?.ajv,
  translate: () => t.value,
});
const {
  cancelDelete,
  confirmDelete,
  needsDeleteConfirmation,
  isNestedComplexType,
  selectCurrentPath,
  showTreeView,
} = tree;
const detail = computed(() => mixedTreeDetail(tree.selectedNode.value, selected.value));
const showClear = computed(() => canClear.value && control.value.data !== undefined);
const selectedType = computed(() => selected.value?.label ?? null);
const primitiveBranch = computed(() =>
  isComplex.value || selectedType.value === 'null' ? undefined : selected.value,
);
const showComplexFrame = computed(() => isComplex.value && !isNestedComplexType.value);
const nestedBranch = computed(() => (showComplexFrame.value ? selected.value : undefined));
const showCollapseAction = computed(() => showComplexFrame.value && collapsible.value);
const collapseLabel = computed(() =>
  expanded.value
    ? t.value('mixed.collapseEditor', 'Collapse editor')
    : t.value('mixed.expandEditor', 'Expand editor'),
);

function onDeleteDialogVisibility(visible: boolean) {
  if (!visible) cancelDelete();
}
</script>

<style scoped>
.jsonforms-vuetify-mixed {
  min-width: 0;
  container-type: inline-size;
}

.jsonforms-vuetify-mixed-fields {
  display: grid;
  grid-template-columns: minmax(8rem, 1fr) minmax(0, 2fr);
  align-items: start;
  gap: 0.75rem;
}

@container (max-width: 38rem) {
  .jsonforms-vuetify-mixed-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
