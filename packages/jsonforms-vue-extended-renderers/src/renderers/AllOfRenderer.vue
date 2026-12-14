<template>
  <div v-if="control.visible">
    <DispatchRenderer v-if="combined" v-bind="combined" />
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
  controlDispatchProps,
  isWholeValueControl,
  useOneOfEnclosing,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  createCombinatorRenderInfos,
  findUISchema,
  isInherentlyEnabled,
  isInherentlyReadonly,
  type ControlElement,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsAllOfControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { allOfFields } from '../util/allOfFields';

const props = defineProps(rendererProps<ControlElement>());
const { control } = useJsonFormsAllOfControl(props as RendererProps<ControlElement>);
const parent = useJsonForms();
const presentation = computed(() => allOfFields(control.value.schema, control.value.rootSchema));
const delegation = computed(() => {
  const current = control.value;
  const args = [
    { jsonforms: parent },
    props,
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
const shared = useOneOfEnclosing(() => control.value.schema);
const enclosing = computed(() => {
  const layout = shared.layout.value;
  if (layout) return controlDispatchProps(delegation, shared.schema.value, layout);
});

const combined = computed(() => {
  const { schema, uischema, path, uischemas, rootSchema } = control.value;
  const defaultLayout: UISchemaElement = { type: 'VerticalLayout' };
  const layout = findUISchema(
    uischemas,
    schema,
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
  const { schema, rootSchema, uischema, path, uischemas } = control.value;
  return createCombinatorRenderInfos(
    schema.allOf ?? [],
    rootSchema,
    'allOf',
    uischema,
    path,
    uischemas,
  ).map((branch) => controlDispatchProps(delegation, branch.schema, branch.uischema));
});
</script>
