<template>
  <DispatchRenderer v-if="control.visible && delegate" v-bind="delegate" />
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import {
  composePaths,
  createLabelDescriptionFrom,
  hasReadonlyRule,
  toDataPathSegments,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import { rendererProps, useJsonForms, useJsonFormsControl } from '@jsonforms/vue';
import { computed } from 'vue';
import {
  authoredReferenceSchema,
  useAuthoredReadonly,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  scalarCompositionFallback,
  scalarCompositionSchema,
  scalarReferenceComposition,
} from '../util/scalarComposition';
import { provideScalarCompositionFeedback } from '../util/scalarCompositionFeedback';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props);
const authored = () => authoredReferenceSchema(props.schema, props.uischema);
const control = useAuthoredReadonly(binding.control, authored);
const form = useJsonForms();
const ignoreRefSiblings = computed(() => form.core?.ajv?.opts.ignoreKeywordsWithRef ?? false);
const source = computed(() => ({
  ...control.value,
  schema: scalarReferenceComposition(control.value.schema, authored(), ignoreRefSiblings.value),
}));
const projected = computed(() =>
  scalarCompositionSchema(source.value.schema, source.value.rootSchema, ignoreRefSiblings.value),
);
const delegate = computed(() => {
  const { label, path, required, enabled, readonly, renderers, cells, uischema } = control.value;
  const presentation = projected.value ?? scalarCompositionFallback(control.value.schema);
  const shown = createLabelDescriptionFrom(uischema, presentation).show;
  const pieces = toDataPathSegments(uischema.scope);
  const property = pieces.pop();
  const scoped = property !== undefined;
  const scope = scoped ? `#/properties/${property.replace(/~/g, '~0').replace(/\//g, '~1')}` : '#';
  const schema = scoped
    ? ({
        type: 'object',
        properties: { [property]: presentation },
        required: required ? [property] : undefined,
      } as JsonSchema)
    : presentation;
  return {
    schema,
    uischema: {
      ...uischema,
      label: shown ? label || uischema.label : false,
      options: hasReadonlyRule(uischema) ? { ...uischema.options, readonly } : uischema.options,
      scope,
      rule: undefined,
    },
    path: scoped ? pieces.reduce(composePaths, props.path) : path,
    enabled,
    readonly,
    renderers,
    cells,
  };
});

provideScalarCompositionFeedback(source, projected);
</script>
