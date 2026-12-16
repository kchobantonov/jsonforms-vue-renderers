import { hasReadonlyRule, isInherentlyReadonly, type JsonSchema } from '@jsonforms/core';
import { useJsonForms, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, type Ref } from 'vue';
import { schemaIsReadonly } from '../objects/schemaConjunction';

type BoundControl = ReturnType<typeof useJsonFormsControl>['control']['value'];

export function useAuthoredReadonly<T extends BoundControl>(
  control: Readonly<Ref<T>>,
  authored: () => JsonSchema | undefined,
) {
  const jsonforms = useJsonForms();
  return computed(() => {
    const bound = control.value;
    if (bound.readonly || hasReadonlyRule(bound.uischema)) return bound;
    if (!schemaIsReadonly(authored() ?? bound.schema, bound.rootSchema, jsonforms.core?.ajv))
      return bound;
    return {
      ...bound,
      readonly: isInherentlyReadonly(
        { jsonforms },
        bound,
        bound.uischema,
        { readOnly: true },
        jsonforms.core?.data,
        bound.config,
      ),
    };
  });
}
