<template>
  <div :class="{ 'jsonforms-mixed-fixed-type-inline': inlineType }">
    <div
      v-if="fixedType && $slots['type-selector']"
      class="jsonforms-mixed-fixed-type"
      :class="{ 'jsonforms-mixed-fixed-type-full-width': complexType }"
    >
      <slot name="type-selector" :selector="selector" />
    </div>
    <MixedNodeEditor
      v-if="showValue && node.needsIsolatedEditor"
      :node="node"
      :root-schema="rootSchema"
      :uischema="registeredDetail"
      :registry-path="registryPath"
      :update-node="updateNode"
      @navigate="emit('navigate', $event)"
    />
    <DispatchRenderer
      v-else-if="showValue"
      :class="contentClass"
      :schema="detail.schema"
      :uischema="registeredDetail ?? detail.uischema"
      :path="detail.path"
      :renderers="renderers"
      :cells="cells"
      :enabled="detail.enabled"
      :readonly="detail.readonly"
    />
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import {
  UPDATE_DATA,
  findUISchema,
  type CoreActions,
  type JsonFormsCellRendererRegistryEntry,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
} from '@jsonforms/core';
import { useDispatch, useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, inject, provide, useId, useSlots, watch, type InjectionKey } from 'vue';
import {
  getSchemaTypesAsArray,
  isMixedValueSchema,
  mixedTreeArrayTargets,
  resolveMixedSchema,
  type MixedTreeNode,
  type MixedTreeNodeControl,
  MixedTreeNavigationContextSymbol,
  MixedTreeValueScope,
  retainMixedTreeValueOnUpdate,
  providePendingEditScope,
} from '@chobantonov/jsonforms-vue-renderer-common';

import MixedNodeEditor from './MixedNodeEditor.vue';

const props = defineProps<{
  node: MixedTreeNode;
  detail: MixedTreeNodeControl;
  rootValue: unknown;
  rootSchema: JsonSchema;
  renderers: JsonFormsRendererRegistryEntry[];
  cells: JsonFormsCellRendererRegistryEntry[];
  updateNode: (nodeId: string, previous: unknown, value: unknown) => boolean;
  contentClass?: string;
  dynamicPropertyContext?: InjectionKey<boolean>;
}>();
const emit = defineEmits<{ navigate: [segments: string[]] }>();
const slots = useSlots();
const t = useTranslator();
const id = `${useId()}-mixed-detail-type`;
const fixedSchema = computed(() => {
  if (!props.node.segments.length) return undefined;
  const schema = resolveMixedSchema(props.detail.schema, props.rootSchema);
  return isMixedValueSchema(schema) ? undefined : schema;
});
const fixedType = computed(() => {
  const schema = fixedSchema.value;
  if (!schema || !slots['type-selector']) return undefined;
  const types = getSchemaTypesAsArray(schema);
  return types.length === 1 ? types[0] : undefined;
});
const selector = computed(() => {
  const type = fixedType.value ?? '';
  return {
    id,
    label: t.value('mixed.typeLabel', 'Value type'),
    items: [{ label: t.value(type, type), value: type }],
    value: type,
    disabled: !props.detail.enabled || props.detail.readonly,
  };
});
const showValue = computed(() => fixedType.value !== 'null');
const complexType = computed(() => fixedType.value === 'object' || fixedType.value === 'array');
const inlineType = computed(() => !!fixedType.value && !complexType.value && showValue.value);

const cancelEdits = providePendingEditScope();
const form = useJsonForms();
const registryPath = computed(() =>
  props.node.needsIsolatedEditor
    ? [props.detail.path, ...props.node.segments].filter(Boolean).join('.')
    : props.detail.path,
);
const registeredDetail = computed(() => {
  // The mixed renderer looks up the active type after resolving its branch.
  const schema = fixedSchema.value;
  if (!schema || !form.uischemas?.length) return undefined;
  const fallback = props.detail.uischema;
  const ui = findUISchema(form.uischemas, schema, '#', registryPath.value, () => fallback);
  return ui === fallback ? undefined : ui;
});
const navigation = inject(MixedTreeNavigationContextSymbol, undefined);
if (navigation) {
  provide(MixedTreeNavigationContextSymbol, {
    ...navigation,
    selectedDetailPath: () => (props.node.segments.length ? props.detail.path : undefined),
  });
}
const dispatch = useDispatch();
const retainValue = computed(
  () => !props.node.needsIsolatedEditor && (props.node.isDynamicProperty || props.node.isArrayItem),
);
// The selected binding owns its clear policy. Descendants keep their normal value semantics.
if (props.dynamicPropertyContext && props.node.segments.length) {
  provide(props.dynamicPropertyContext, false);
}
provide(MixedTreeValueScope, () =>
  retainValue.value ? { form, path: props.detail.path } : undefined,
);
provide('dispatch', (action: CoreActions) => {
  dispatch(
    retainValue.value && action.type === UPDATE_DATA && action.path === props.detail.path
      ? retainMixedTreeValueOnUpdate(action, props.detail.schema.type)
      : action,
  );
});

watch(
  () => mixedTreeArrayTargets(props.rootValue, props.node.segments),
  (targets, previous) => {
    if (
      targets.length !== previous.length ||
      targets.some((target, i) => !Object.is(target, previous[i]))
    ) {
      cancelEdits();
    }
  },
  { flush: 'sync' },
);
</script>

<style scoped>
.jsonforms-mixed-fixed-type {
  inline-size: min(100%, 10rem);
  min-inline-size: 0;
  margin-block-end: 0.5rem;
}

.jsonforms-mixed-fixed-type-full-width {
  inline-size: 100%;
}

.jsonforms-mixed-fixed-type-inline {
  display: grid;
  grid-template-columns: minmax(0, 10rem) minmax(0, 1fr);
  align-items: start;
  gap: 0.75rem;
}

@container jsonforms-mixed-detail (max-width: 28rem) {
  .jsonforms-mixed-fixed-type-inline {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
