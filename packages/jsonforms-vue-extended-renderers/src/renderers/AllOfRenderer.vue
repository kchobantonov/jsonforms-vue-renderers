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
import {
  controlDispatchProps,
  isWholeValueControl,
  useOneOfEnclosing,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  createCombinatorRenderInfos,
  findUISchema,
  type ControlElement,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsAllOfControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { allOfFields } from '../util/allOfFields';

const props = defineProps(rendererProps<ControlElement>());
const { control } = useJsonFormsAllOfControl(props as RendererProps<ControlElement>);
const shared = useOneOfEnclosing(() => control.value.schema);
const enclosing = computed(() => {
  const layout = shared.layout.value;
  if (layout) return controlDispatchProps(control, shared.schema.value, layout);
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
    return controlDispatchProps(control, allOfFields(schema, rootSchema), layout);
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
  ).map((branch) => controlDispatchProps(control, branch.schema, branch.uischema));
});
</script>
