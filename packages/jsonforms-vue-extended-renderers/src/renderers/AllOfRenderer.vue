<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="resolvedOnly" v-bind="resolvedOnly" />
    <DispatchRenderer v-else-if="combined" v-bind="combined" />
    <template v-else>
      <DispatchRenderer v-if="enclosing" v-bind="enclosing" />
      <template v-for="(branch, index) in branches" :key="index">
        <DispatchRenderer v-bind="branch" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import {
  authoredReferenceSchema,
  controlDispatchProps,
  isWholeValueControl,
  useAuthoredReadonly,
  useOneOfEnclosing,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  createCombinatorRenderInfos,
  findUISchema,
  isInherentlyEnabled,
  isInherentlyReadonly,
  Resolve,
  type ControlElement,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsAllOfControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { allOfFields, allOfReferenceView } from '../util/allOfFields';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsAllOfControl(props as RendererProps<ControlElement>);
const authored = computed(() => authoredReferenceSchema(props.schema, props.uischema));
const control = useAuthoredReadonly(binding.control, () => authored.value);
const parent = useJsonForms();
const applyRefSiblings = computed(() => !parent.core?.ajv?.opts.ignoreKeywordsWithRef);
const enclosingSchema = computed(() => {
  const { schema, rootSchema } = control.value;
  return allOfReferenceView(
    schema,
    applyRefSiblings.value ? authored.value : undefined,
    rootSchema,
  );
});
const branchSchemas = computed(() => {
  const branches = enclosingSchema.value.allOf ?? [];
  if (!applyRefSiblings.value) return branches;
  const { rootSchema } = control.value;
  return branches.map((branch) => {
    const resolved = branch.$ref && Resolve.schema(rootSchema, branch.$ref, rootSchema);
    if (!resolved) return branch;
    const view = allOfReferenceView(resolved, branch, rootSchema);
    return view === resolved ? branch : view;
  });
});
const presentation = computed(() => {
  const { rootSchema } = control.value;
  return allOfFields(
    { ...enclosingSchema.value, allOf: branchSchemas.value } as JsonSchema,
    rootSchema,
    !applyRefSiblings.value,
  );
});
const delegation = computed(() => {
  const current = control.value;
  const args = [
    { jsonforms: parent },
    { ...props, readonly: current.readonly },
    current.uischema,
    presentation.value,
    parent.core?.data,
    current.config,
  ] as const;
  return {
    ...current,
    enabled: isInherentlyEnabled(...args),
    readonly: isInherentlyReadonly(...args),
  };
});
const shared = useOneOfEnclosing(() => enclosingSchema.value);
const resolvedOnly = computed(() => {
  const { schema, uischema } = control.value;
  if (applyRefSiblings.value || schema.allOf?.length) return;
  return controlDispatchProps(control, { ...schema }, { ...uischema, scope: '#', rule: undefined });
});
const enclosing = computed(() => {
  const layout = shared.layout.value;
  if (layout) return controlDispatchProps(delegation, shared.schema.value, layout);
});

const combined = computed(() => {
  const { uischema, path, uischemas, rootSchema } = control.value;
  const defaultLayout: UISchemaElement = { type: 'VerticalLayout' };
  const layout = findUISchema(
    uischemas,
    enclosingSchema.value,
    uischema.scope,
    path,
    () => defaultLayout,
    uischema,
    rootSchema,
  );
  if (layout !== defaultLayout && !isWholeValueControl(layout))
    return controlDispatchProps(delegation, presentation.value, layout);
});

const branches = computed(() => {
  const { rootSchema, uischema, path, uischemas } = control.value;
  return createCombinatorRenderInfos(
    branchSchemas.value,
    rootSchema,
    'allOf',
    uischema,
    path,
    uischemas,
  ).map((branch) => controlDispatchProps(delegation, branch.schema, branch.uischema));
});
</script>
