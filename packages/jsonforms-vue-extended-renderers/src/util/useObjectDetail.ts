import {
  Generate,
  findUISchema,
  type GroupLayout,
  type StatePropsOfControlWithDetail,
} from '@jsonforms/core';
import { computed, type Ref } from 'vue';
import {
  showAdditionalPropertyEditor,
  setGeneratedConditionalPositions,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { useConditionalFields } from './useConditionalFields';

export function useObjectDetail(control: Ref<StatePropsOfControlWithDetail>) {
  const { boundary, schemaFor } = useConditionalFields(() => control.value, 'control');
  const detail = computed(() => {
    const { label, path, rootSchema, uischema, uischemas } = control.value;
    const { original, projection } = boundary.value;
    const generate = () => {
      const generated = Generate.uiSchema(
        projection?.schema ?? original,
        path ? 'Group' : 'VerticalLayout',
        undefined,
        rootSchema,
      ) as GroupLayout;
      if (path) generated.label = label;
      if (projection) setGeneratedConditionalPositions(generated.elements, projection);
      return generated;
    };
    return findUISchema(
      uischemas ?? [],
      original,
      uischema.scope,
      path,
      generate,
      uischema,
      rootSchema,
    );
  });
  const schema = computed(() => schemaFor(detail.value));

  function showAdditional(allowWhenMissing: unknown) {
    const { original, projection } = boundary.value;
    return showAdditionalPropertyEditor(
      original,
      control.value.data,
      allowWhenMissing,
      projection?.known,
    );
  }

  return { detail, schema, showAdditional };
}
