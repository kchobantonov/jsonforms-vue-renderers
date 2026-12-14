<template>
  <div v-if="control.visible && options" class="jsonforms-recursive-tree" data-recursive-tree>
    <nav :aria-label="control.label || translate('tree.navigation', 'Tree nodes')">
      <component
        :is="widgets?.tree ?? RecursiveTreeList"
        v-slot="{ item }"
        v-model:expanded="expanded"
        :items="tree.roots"
        :selected-key="selectedKey"
        @select="selectKey"
      >
        <RecursiveTreeRow
          :node="item.node"
          :element="control.uischema"
          :selected="item.node === selected"
          :rename="canRename(item.node)"
          :remove="canDelete(item.node)"
          @select="select"
          @rename="beginRename"
          @remove="requestDelete"
        />
      </component>
      <RecursiveRenameForm
        v-if="rename"
        :id="nameId"
        ref="renameForm"
        v-model="name"
        :restrict="restrict"
        :max-length="renameMaximum"
        :error="renameError"
        @submit="submitRename"
        @cancel="cancelRename"
      />
    </nav>
    <div class="jsonforms-recursive-detail">
      <DispatchRenderer v-bind="editor" :key="selected.path" />
    </div>
    <MixedTypeConfirmation
      v-if="deletion"
      :id="nameId + '-delete'"
      operation="delete"
      :button="widgets?.button"
      :cancel-props="widgets?.buttonProps.action"
      :confirm-props="widgets?.buttonProps.danger"
      @cancel="deletion = undefined"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import { composePaths, type ControlElement, type UISchemaElement } from '@jsonforms/core';
import { rendererProps, useJsonForms, useJsonFormsControl, useTranslator } from '@jsonforms/vue';
import {
  computed,
  nextTick,
  provide,
  ref,
  shallowRef,
  toRaw,
  useId,
  useTemplateRef,
  watch,
  watchEffect,
  type Component,
  type PropType,
} from 'vue';
import RecursiveRenameForm from '../components/RecursiveRenameForm.vue';
import RecursiveTreeRow from '../components/RecursiveTreeRow.vue';
import RecursiveTreeList from '../components/RecursiveTreeList.vue';
import MixedTypeConfirmation from '../components/MixedTypeConfirmation.vue';
import {
  branchValidator,
  containsRemovalGuard,
  maximumStringLength,
  positionalArrayDefinition,
  needsDestructiveConfirmation,
  usePendingEdits,
  recursiveNodes,
  recursiveTreeOptions,
  retainRecursiveSelection,
  type RecursiveNode,
  recursiveTreeNavigation,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { recursiveTreeRegistry } from '../util/recursiveTreeRegistry';
import {
  recursiveTreeItems,
  recursiveTreeKey,
  recursiveTreeWidgets,
  type RecursiveTreeWidgets,
} from '../util/recursiveTreeWidgets';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  arrayRenderer: { type: [Object, Function] as PropType<Component>, required: true },
  widgets: Object as PropType<RecursiveTreeWidgets>,
});
provide(recursiveTreeWidgets, props.widgets);
const { control, handleChange } = useJsonFormsControl(props);
const form = useJsonForms();
const pending = usePendingEdits(form);
const translate = useTranslator();
const nameId = useId();
const renameForm = useTemplateRef('renameForm');
const options = computed(() => recursiveTreeOptions(control.value.uischema));
const nodes = computed(() => {
  const { data, schema, rootSchema, path, label } = control.value;
  const treeOptions = options.value;
  return treeOptions ? recursiveNodes(data, schema, rootSchema, path, treeOptions, label) : [];
});
const previous = shallowRef<RecursiveNode>();
const selected = computed(() => retainRecursiveSelection(nodes.value, previous.value));
const selectedKey = computed(() => (selected.value ? recursiveTreeKey(selected.value) : ''));
const tree = computed(() => recursiveTreeItems(nodes.value));
const expanded = ref<string[]>([]);
watch(selectedKey, revealSelection, { immediate: true });
watch(
  selected,
  (node) => {
    previous.value = node;
  },
  { immediate: true },
);
const byPath = computed(() => new Map(nodes.value.map((node) => [node.path, node])));
const childrenProperty = computed(() => options.value?.childrenProperty ?? '');
const renderers = computed(() =>
  recursiveTreeRegistry(props.arrayRenderer, childrenProperty.value, control.value.renderers),
);

const editor = computed(() => {
  const { uischema, enabled, readonly, cells } = control.value;
  const { path, schema } = selected.value;
  const detail = options.value?.detail ?? { ...uischema, scope: '#', rule: undefined };
  return {
    schema,
    path,
    enabled,
    cells,
    readonly: readonly || selected.value.readonly,
    renderers: renderers.value,
    uischema: {
      ...detail,
      options: { ...detail.options, recursiveTree: undefined },
    } as UISchemaElement,
  };
});

const rename = shallowRef<RecursiveNode>();
const deletion = shallowRef<RecursiveNode>();
const name = ref('');
const renameError = ref('');
const renameTarget = computed(() => {
  const target = rename.value && current(rename.value);
  return target && canRename(target) ? target : undefined;
});
const renameMaximum = computed(() => {
  const schema = renameTarget.value?.nameSchema;
  return schema && maximumStringLength(schema, control.value.rootSchema, form.core?.ajv);
});
watchEffect(() => {
  if (rename.value && !renameTarget.value) cancelRename();
});
pending.register({ cancel: cancelRename });
const restrict = computed(() => {
  const { config, uischema } = control.value;
  return (uischema.options?.restrict ?? config?.restrict) !== false;
});
async function settleEdits() {
  return !pending.pending.value || (await pending.resolve());
}

async function select(path: string) {
  if (!(await settleEdits())) return;
  const node = byPath.value.get(path);
  if (node) {
    previous.value = node;
    cancelRename();
  }
}

function revealSelection() {
  const root = nodes.value[0];
  if (!root) return;
  const keys = new Set(expanded.value);
  keys.add(recursiveTreeKey(root));
  for (let parent = selected.value.parent; parent; parent = parent.parent) {
    keys.add(recursiveTreeKey(parent));
  }
  expanded.value = [...keys];
}

function selectKey(key: string) {
  const item = tree.value.byKey.get(key);
  if (item) void select(item.node.path);
}

provide(recursiveTreeNavigation, {
  label: (path) => byPath.value.get(path)?.label ?? '',
  select,
});

function writable(node: RecursiveNode) {
  return (
    control.value.visible && control.value.enabled && !control.value.readonly && !node.readonly
  );
}

function canRename(node: RecursiveNode) {
  const field = node.nameSchema as typeof node.nameSchema & { readOnly?: boolean };
  return !!(
    writable(node) &&
    field &&
    !field.readOnly &&
    field.const === undefined &&
    (!field.type || field.type === 'string')
  );
}

function childIndex(node: RecursiveNode) {
  return Number(node.path.slice(node.path.lastIndexOf('.') + 1));
}

function childrenOf(parent: RecursiveNode) {
  const children = (parent.data as Record<string, unknown>)[childrenProperty.value];
  return Array.isArray(children) ? children : undefined;
}

function canDelete(node: RecursiveNode) {
  const { parent } = node;
  return !!parent && writable(node) && canDeleteChild(parent, childIndex(node));
}

function canDeleteChild(parent: RecursiveNode, index: number) {
  const children = childrenOf(parent);
  const prefix = parent.collection
    ? positionalArrayDefinition(parent.collection)?.prefix
    : undefined;
  return (
    !!children &&
    index >= (prefix?.length ?? 0) &&
    (!restrict.value || preservesChildMinimum(parent, children, index))
  );
}

function preservesChildMinimum(parent: RecursiveNode, children: unknown[], index: number) {
  const { collection } = parent;
  if (children.length <= (collection?.minItems ?? 0)) return false;
  const permitsDelete = containsRemovalGuard(form.core?.ajv, collection, control.value.rootSchema);
  return permitsDelete?.(children, [index]) !== false;
}

function current(request: RecursiveNode) {
  const node = byPath.value.get(request.path);
  return node && toRaw(node.data) === toRaw(request.data) ? node : undefined;
}

async function beginRename(node: RecursiveNode) {
  if (!(await settleEdits())) return;
  const target = current(node);
  if (!target || !canRename(target)) return;
  rename.value = target;
  const value = (target.data as Record<string, unknown>)?.[options.value!.labelProperty];
  name.value = typeof value === 'string' ? value : '';
  renameError.value = '';
  await nextTick();
  renameForm.value?.select();
}

function cancelRename() {
  rename.value = undefined;
}

function submitRename() {
  const target = renameTarget.value;
  if (!target || renameForm.value?.composing) return;
  if (!name.value.trim() || !validName(target, name.value)) {
    renameError.value = translate.value('tree.invalidName', 'Enter a valid name.');
    return;
  }
  // Replacing the node preserves literal label-property names and sibling data.
  handleChange(target.path, {
    ...(target.data as object),
    [options.value!.labelProperty]: name.value,
  });
  cancelRename();
}

function validName(target: RecursiveNode, value: string) {
  const core = form.core;
  if (!core?.ajv) return true;
  const validate = branchValidator(core.ajv, target.nameSchema!, core.schema);
  return Boolean(validate?.(value));
}

async function requestDelete(node: RecursiveNode) {
  if (!(await settleEdits())) return;
  const target = current(node);
  if (!target || !canDelete(target)) return;
  const { uischema, config } = control.value;
  deletion.value = target;
  if (!needsDestructiveConfirmation([target.data], 'delete', 'mixed', uischema.options, config))
    confirmDelete();
}

function confirmDelete() {
  const request = deletion.value;
  deletion.value = undefined;
  const target = request && current(request);
  if (!target || !canDelete(target) || !target.parent) return;
  const items = childrenOf(target.parent);
  if (!items) return;
  const index = childIndex(target);
  handleChange(
    composePaths(target.parent.path, childrenProperty.value),
    items.filter((_, i) => i !== index),
  );
}
</script>

<style scoped>
.jsonforms-recursive-tree {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: flex-start;
}
.jsonforms-recursive-tree nav {
  flex: 1 1 15rem;
  min-inline-size: 0;
}
.jsonforms-recursive-detail {
  flex: 2 1 20rem;
  min-inline-size: 0;
}
</style>
