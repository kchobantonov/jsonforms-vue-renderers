<template>
  <div v-if="control.visible && options" class="jsonforms-recursive-tree" data-recursive-tree>
    <nav :aria-label="control.label || translate('tree.navigation', 'Tree nodes')">
      <ul>
        <RecursiveTreeRow
          v-for="node in nodes"
          :key="node.path"
          :node="node"
          :element="control.uischema"
          :selected="node === selected"
          :rename="canRename(node)"
          :remove="canDelete(node)"
          @select="select"
          @rename="beginRename"
          @remove="requestDelete"
        />
      </ul>
      <form v-if="rename" class="jsonforms-recursive-rename" @submit.prevent="submitRename">
        <label :for="nameId">{{ translate('tree.renameNode', 'Rename node') }}</label>
        <input
          :id="nameId"
          ref="nameInput"
          v-model="name"
          :aria-invalid="!!renameError"
          :aria-describedby="renameError ? nameId + '-error' : undefined"
        />
        <p v-if="renameError" :id="nameId + '-error'" role="alert">{{ renameError }}</p>
        <button type="submit">{{ translate('confirm.accept', 'Confirm') }}</button>
        <button type="button" @click="rename = undefined">
          {{ translate('confirm.decline', 'Cancel') }}
        </button>
      </form>
    </nav>
    <div class="jsonforms-recursive-detail">
      <DispatchRenderer v-bind="editor" :key="selected.path" />
    </div>
    <MixedTypeConfirmation
      v-if="deletion"
      :id="nameId + '-delete'"
      operation="delete"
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
  type Component,
  type PropType,
} from 'vue';
import RecursiveTreeRow from '../components/RecursiveTreeRow.vue';
import MixedTypeConfirmation from '../components/MixedTypeConfirmation.vue';
import {
  branchValidator,
  needsDestructiveConfirmation,
  usePendingEdits,
  recursiveNodes,
  recursiveTreeOptions,
  retainRecursiveSelection,
  type RecursiveNode,
  recursiveTreeNavigation,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { recursiveTreeRegistry } from '../util/recursiveTreeRegistry';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  arrayRenderer: { type: [Object, Function] as PropType<Component>, required: true },
});
const { control, handleChange } = useJsonFormsControl(props);
const form = useJsonForms();
const pending = usePendingEdits(form);
const translate = useTranslator();
const nameId = useId();
const nameInput = useTemplateRef('nameInput');
const options = computed(() => recursiveTreeOptions(control.value.uischema));
const nodes = computed(() => {
  const { data, schema, rootSchema, path, label } = control.value;
  const treeOptions = options.value;
  return treeOptions ? recursiveNodes(data, schema, rootSchema, path, treeOptions, label) : [];
});
const previous = shallowRef<RecursiveNode>();
const selected = computed(() => retainRecursiveSelection(nodes.value, previous.value));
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

async function settleEdits() {
  return !pending.pending.value || (await pending.resolve());
}

async function select(path: string) {
  if (!(await settleEdits())) return;
  const node = byPath.value.get(path);
  if (node) {
    previous.value = node;
    rename.value = undefined;
  }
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

function canDelete(node: RecursiveNode) {
  return !!(
    node.parent &&
    writable(node) &&
    node.parent.childCount > (node.parent.collection?.minItems ?? 0)
  );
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
  nameInput.value?.select();
}

function submitRename() {
  const request = rename.value;
  const target = request && current(request);
  if (!target || !canRename(target)) {
    rename.value = undefined;
    return;
  }
  const core = form.core;
  const validate = core?.ajv && branchValidator(core.ajv, target.nameSchema!, core.schema);
  if (!name.value.trim() || (core?.ajv && (!validate || !validate(name.value)))) {
    renameError.value = translate.value('tree.invalidName', 'Enter a valid name.');
    return;
  }
  // Replacing the node preserves literal label-property names and sibling data.
  handleChange(target.path, {
    ...(target.data as object),
    [options.value!.labelProperty]: name.value,
  });
  rename.value = undefined;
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
  const items = (target.parent.data as Record<string, unknown>)[childrenProperty.value];
  if (!Array.isArray(items)) return;
  const index = Number(target.path.slice(target.path.lastIndexOf('.') + 1));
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
.jsonforms-recursive-tree ul {
  list-style: none;
  padding: 0;
  margin: 0;
}
.jsonforms-recursive-rename button {
  font: inherit;
  cursor: pointer;
}
.jsonforms-recursive-detail {
  flex: 2 1 20rem;
  min-inline-size: 0;
}
.jsonforms-recursive-rename {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.5rem;
}
.jsonforms-recursive-rename input {
  min-inline-size: 0;
  max-inline-size: 100%;
  border: 1px solid currentColor;
}
</style>
