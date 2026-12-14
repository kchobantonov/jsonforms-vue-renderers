import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { JsonFormsRendererRegistryEntry, JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonForms } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import { computed, defineComponent, h, markRaw, provide, reactive, toRaw, toRefs } from 'vue';
import { shareErrorOwnership, sharePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';

import type { SchemaResourceView } from './schemaResources';

export function schemaPresentationRenderers(
  entries: JsonFormsRendererRegistryEntry[],
  source: JsonSchema,
  view: SchemaResourceView,
): JsonFormsRendererRegistryEntry[] {
  if (source === view.schema) return entries;
  const renderer = defineComponent({
    name: 'SchemaResourcePresentation',
    inheritAttrs: false,
    props: rendererProps(),
    setup(props, { attrs }) {
      const parent = useJsonForms();
      const projectErrors = (errors: ErrorObject[] | undefined) =>
        errors?.map((error) => {
          const parentSchema = error.parentSchema && view.projected.get(toRaw(error.parentSchema));
          return parentSchema ? { ...error, parentSchema } : error;
        });
      const presentation = reactive({
        ...toRefs(parent),
        renderers: entries,
        core: computed(() => {
          const core = parent.core;
          return (
            core && {
              ...core,
              schema: view.schema,
              errors: projectErrors(core.errors),
              additionalErrors: projectErrors(core.additionalErrors),
            }
          );
        }),
      });
      sharePendingEdits(parent, presentation);
      shareErrorOwnership(parent, presentation);
      provide('jsonforms', presentation);
      return () =>
        h(DispatchRenderer, { ...attrs, ...props, schema: view.schema, renderers: entries });
    },
  });
  return markRaw([
    {
      tester: (_ui, schema, context) =>
        toRaw(schema) === toRaw(source) && toRaw(context.rootSchema) === toRaw(source)
          ? Number.POSITIVE_INFINITY
          : -1,
      renderer,
    },
    ...entries,
  ]);
}
