<template>
  <div v-if="control.visible && options" class="jsonforms-recursive-tree" data-recursive-tree>
    <nav
      ref="navigation"
      tabindex="-1"
      :aria-label="control.label || translate('tree.navigation', 'Tree nodes')"
    >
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
          :segments="nodeSegments(item.node)"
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
      <SectionValidationSummary
        v-if="widgets"
        :key="'summary-' + selected.path"
        :layout="editor"
        :segments="nodeSegments(selected)"
        :indicator-element="control.uischema"
        :node-at="summaryNode"
        :fallback-path="selected.label"
        :button="widgets.button"
        :button-props="widgets.buttonProps.link"
        item
      />
      <IsolatedValueEditor
        v-if="isolated"
        :key="selected.path"
        :value="selected.data"
        :schema="editor.schema"
        :segments="nodeSegments(selected)"
        :root-schema="control.rootSchema"
        :uischema="editor.uischema"
        :renderers="editor.renderers"
        :readonly="!writable(selected)"
        :update="updateSelected"
        share-pending
      />
      <DispatchRenderer v-else v-bind="editor" :key="selected.path" />
    </div>
    <component v-if="nativeRemoveDialog" :is="nativeRemoveDialog" :removal="removeDialog" />
    <MixedTypeConfirmation
      v-else-if="deletion"
      :id="nameId + '-delete'"
      operation="delete"
      :button="widgets?.button"
      :cancel-props="widgets?.buttonProps.action"
      :confirm-props="widgets?.buttonProps.danger"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import {
  findUISchema,
  isControl,
  resolveData,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import { rendererProps, useJsonForms, useJsonFormsControl, useTranslator } from '@jsonforms/vue';
import {
  computed,
  inject,
  nextTick,
  onScopeDispose,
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
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import IsolatedValueEditor from '../components/IsolatedValueEditor.vue';
import {
  branchValidator,
  containsRemovalGuard,
  maximumStringLength,
  positionalArrayDefinition,
  needsDestructiveConfirmation,
  type CollectionRemoveDialogState,
  usePendingEdits,
  recursiveNodes,
  recursiveTreeOptions,
  retainRecursiveSelection,
  type RecursiveNode,
  recursiveTreeNavigation,
  readSegments,
  replaceAtSegments,
  requiresLiteralEditor,
  resolveEditorDetail,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { recursiveTreeRegistry } from '../util/recursiveTreeRegistry';
import { documentSegments, IsolatedDocumentKey } from '../util/isolatedDocument';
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
const outerDocument = inject(IsolatedDocumentKey, undefined);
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
const isolated = computed(() => selected.value.segments.some(requiresLiteralEditor));
const rootSegments = computed(() => documentSegments(undefined, control.value.path));
const documentRootSegments = computed(() => documentSegments(outerDocument, control.value.path));
const nodeSegments = (node: RecursiveNode) => [...rootSegments.value, ...node.segments];
const bySegments = computed(
  () =>
    new Map(
      nodes.value.map((node) => [
        JSON.stringify([...documentRootSegments.value, ...node.segments]),
        node,
      ]),
    ),
);
const renderers = computed(() =>
  recursiveTreeRegistry(
    props.arrayRenderer,
    childrenProperty.value,
    control.value.renderers,
    options.value?.labelProperty,
  ),
);

function detailFor(node: RecursiveNode) {
  const { uischema, rootSchema } = control.value;
  const fallback = { ...uischema, scope: '#', rule: undefined };
  const detail = resolveEditorDetail(
    options.value?.detail,
    form.uischemas ?? [],
    node.schema,
    node.path,
    rootSchema,
    fallback,
  );
  return { ...detail, options: { ...detail.options, recursiveTree: undefined } };
}

const editor = computed(() => {
  const { enabled, readonly, cells } = control.value;
  const node = selected.value;
  return {
    schema: node.schema,
    path: node.path,
    enabled,
    cells,
    readonly: readonly || node.readonly,
    renderers: renderers.value,
    uischema: detailFor(node),
  };
});

function summaryNode(path: string, segments: string[]) {
  const node = findNode([...(outerDocument?.segments() ?? []), ...segments]);
  if (!node) return;
  const schema = node.branchSchema;
  const detail = detailFor(node);
  const element =
    isControl(detail) && detail.scope === '#'
      ? findUISchema(
          form.uischemas ?? [],
          schema,
          '#',
          path,
          'VerticalLayout',
          detail,
          control.value.rootSchema,
        )
      : detail;
  return { schema, element };
}

const rename = shallowRef<{ node: RecursiveNode; property: string; original: string }>();
const deletion = shallowRef<{ node: RecursiveNode; scope: string; property: string }>();
const navigation = useTemplateRef<HTMLElement>('navigation');
const nativeRemoveDialog = computed(() =>
  navigation.value?.closest('dialog') ? undefined : props.widgets?.removeDialog,
);
let deleteTrigger: HTMLElement | undefined;
const name = ref('');
const renameError = ref('');
const renameTarget = computed(() => {
  const draft = rename.value;
  if (!draft || draft.property !== options.value?.labelProperty) return;
  const target = current(draft.node);
  return target && canRename(target) ? target : undefined;
});
const renameMaximum = computed(() => {
  const schema = renameTarget.value?.nameSchema;
  return schema && maximumStringLength(schema, control.value.rootSchema, form.core?.ajv);
});
watchEffect(() => {
  if (rename.value && !renameTarget.value) cancelRename();
});
pending.register({
  cancel: cancelRename,
  isBlocked: () => !!rename.value && name.value !== rename.value.original,
});
const restrict = computed(() => {
  const { config, uischema } = control.value;
  return (uischema.options?.restrict ?? config?.restrict) !== false;
});
async function settleEdits() {
  return !pending.pending.value || (await pending.resolve());
}

let selectionRequest = 0;
onScopeDispose(() => {
  selectionRequest++;
  deletion.value = undefined;
});

function findNode(path: string | readonly string[]) {
  return typeof path === 'string'
    ? byPath.value.get(path)
    : bySegments.value.get(JSON.stringify(path));
}

async function select(path: string | readonly string[]) {
  const request = ++selectionRequest;
  const node = findNode(path);
  const scope = control.value.path;
  if (!node || !(await settleEdits())) return;
  if (request !== selectionRequest || scope !== control.value.path || !control.value.visible)
    return;
  const target = current(node);
  if (!target) return;
  previous.value = target;
  cancelRename();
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
  label: (path) => findNode(path)?.label ?? '',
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
  return Number(node.segments[node.segments.length - 1]);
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
  return (
    !!children &&
    (parent.collectionConstraints ?? []).every((collection) => {
      const prefix = positionalArrayDefinition(collection)?.prefix;
      return (
        index >= (prefix?.length ?? 0) &&
        (!restrict.value || preservesChildMinimum(collection, children, index))
      );
    })
  );
}

function preservesChildMinimum(collection: JsonSchema, children: unknown[], index: number) {
  if (children.length <= (collection.minItems ?? 0)) return false;
  const permitsDelete = containsRemovalGuard(form.core?.ajv, collection, control.value.rootSchema);
  return permitsDelete?.(children, [index]) !== false;
}

function current(request: RecursiveNode) {
  const node = byPath.value.get(request.path);
  return node && toRaw(node.data) === toRaw(request.data) ? node : undefined;
}

function writeNodeValue(segments: string[], previous: unknown, value: unknown) {
  const path = control.value.path;
  const root = resolveData(form.core?.data, path);
  if (!Object.is(toRaw(readSegments(root, segments)), toRaw(previous))) return false;
  if (segments.some(requiresLiteralEditor)) {
    handleChange(path, replaceAtSegments(root, segments, value));
  } else {
    handleChange([...rootSegments.value, ...segments].join('.'), value);
  }
  return true;
}

function updateSelected(previous: unknown, value: unknown) {
  const node = selected.value;
  return writable(node) && value !== undefined && writeNodeValue(node.segments, previous, value);
}

async function beginRename(node: RecursiveNode) {
  if (!(await settleEdits())) return;
  const target = current(node);
  const property = options.value?.labelProperty;
  if (!property || !target || !canRename(target)) return;
  const value = (target.data as Record<string, unknown>)[property];
  const original = typeof value === 'string' ? value : '';
  name.value = original;
  rename.value = { node: target, property, original };
  renameError.value = '';
  await nextTick();
  renameForm.value?.select();
}

function cancelRename() {
  rename.value = undefined;
}

function submitRename() {
  const draft = rename.value;
  const target = renameTarget.value;
  if (!draft || !target || renameForm.value?.composing) return;
  if (!name.value.trim() || !validName(target, name.value)) {
    renameError.value = translate.value('tree.invalidName', 'Enter a valid name.');
    return;
  }
  // Replacing the node preserves literal label-property names and sibling data.
  writeNodeValue(target.segments, target.data, {
    ...(target.data as object),
    [draft.property]: name.value,
  });
  cancelRename();
}

function validName(target: RecursiveNode, value: string) {
  const core = form.core;
  if (!core?.ajv) return true;
  const validate = branchValidator(core.ajv, target.nameSchema!, core.schema);
  return Boolean(validate?.(value));
}

async function requestDelete(node: RecursiveNode, event: MouseEvent) {
  const trigger = event.currentTarget;
  const scope = control.value.path;
  const property = childrenProperty.value;
  if (!(await settleEdits())) return;
  await nextTick();
  if (deletion.value || scope !== control.value.path || property !== childrenProperty.value) return;
  const target = current(node);
  if (!target || !canDelete(target)) return;
  const { uischema, config } = control.value;
  if (needsDestructiveConfirmation(target.data, 'delete', 'mixed', uischema.options, config)) {
    deleteTrigger = trigger instanceof HTMLElement ? trigger : undefined;
    deletion.value = { node: target, scope, property };
  } else {
    removeChild(target);
  }
}

function cancelDelete() {
  deletion.value = undefined;
}

function restoreDeleteFocus(event?: Event) {
  if (deletion.value) return;
  event?.preventDefault();
  const trigger = deleteTrigger;
  deleteTrigger = undefined;
  const target = trigger?.isConnected && !trigger.matches(':disabled') ? trigger : navigation.value;
  target?.focus({ preventScroll: true });
}

const removeDialog = {
  isConfirming: computed(() => deletion.value !== undefined),
  confirmation: computed(() => ({
    title: translate.value('confirm.delete.title', 'Delete this value?'),
    message: translate.value(
      'confirm.delete.message',
      'The value will be removed. This cannot be undone from here.',
    ),
    cancel: translate.value('confirm.decline', 'Cancel'),
    accept: translate.value('confirm.accept', 'Confirm'),
  })),
  confirmRemoval: confirmDelete,
  cancelRemoval: cancelDelete,
  restoreFocus: restoreDeleteFocus,
} satisfies CollectionRemoveDialogState;

async function confirmDelete() {
  const request = deletion.value;
  if (!request) return;
  const settled = await settleEdits();
  // Hosts may replace the tree in response to a flushed edit.
  await nextTick();
  if (deletion.value !== request) return;
  deletion.value = undefined;
  if (
    !settled ||
    request.scope !== control.value.path ||
    request.property !== childrenProperty.value
  )
    return;
  removeChild(request.node);
}

function removeChild(node: RecursiveNode) {
  const target = current(node);
  if (!target || !canDelete(target) || !target.parent) return;
  const items = childrenOf(target.parent);
  if (!items) return;
  const index = childIndex(target);
  writeNodeValue(
    [...target.parent.segments, childrenProperty.value],
    items,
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
