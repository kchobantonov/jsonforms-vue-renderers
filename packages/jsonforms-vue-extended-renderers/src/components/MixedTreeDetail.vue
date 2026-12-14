<template>
  <MixedNodeEditor
    v-if="node.needsIsolatedEditor"
    :node="node"
    :root-schema="rootSchema"
    :update-node="updateNode"
    @navigate="emit('navigate', $event)"
  />
  <DispatchRenderer
    v-else
    :class="contentClass"
    :schema="detail.schema"
    :uischema="detail.uischema"
    :path="detail.path"
    :renderers="renderers"
    :cells="cells"
    :enabled="detail.enabled"
    :readonly="detail.readonly"
  />
</template>

<script setup lang="ts">
import {
  UPDATE_DATA,
  type CoreActions,
  type JsonFormsCellRendererRegistryEntry,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
} from '@jsonforms/core';
import { DispatchRenderer, useDispatch, useJsonForms } from '@jsonforms/vue';
import { computed, inject, provide, watch, type InjectionKey } from 'vue';
import {
  mixedTreeArrayTargets,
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
const cancelEdits = providePendingEditScope();
const form = useJsonForms();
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
