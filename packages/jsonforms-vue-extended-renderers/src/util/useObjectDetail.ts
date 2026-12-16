import {
  Generate,
  findUISchema,
  type GroupLayout,
  type StatePropsOfControlWithDetail,
  type UISchemaElement,
} from '@jsonforms/core';
import { computed, type Component, type Ref, type VNode } from 'vue';
import isEqual from 'lodash/isEqual';
import {
  showAdditionalPropertyEditor,
  setGeneratedConditionalPositions,
} from '@chobantonov/jsonforms-vue-renderer-common';

import { objectTitle, provideObjectControl } from './objectValidation';
import { useConditionalFields } from './useConditionalFields';

export function useObjectDetail(
  control: Ref<StatePropsOfControlWithDetail>,
  presentation: {
    frame?: Component;
    allowAdditionalPropertiesIfMissing?: () => unknown;
    additional?: (
      show: (allowWhenMissing: unknown) => boolean,
      embedded: boolean,
    ) => VNode | undefined;
  } = {},
) {
  provideObjectControl(control, {
    frame: presentation.frame,
    hasAdditionalEditor: () =>
      !!presentation.additional &&
      showAdditional(presentation.allowAdditionalPropertiesIfMissing?.()),
    additional:
      presentation.additional &&
      (() =>
        presentation.additional?.(
          showAdditional,
          !!control.value.path || detail.value.type === 'Group',
        )),
  });
  const { boundary, schemaFor } = useConditionalFields(() => control.value, 'control');
  const detail = computed<UISchemaElement>((previous) => {
    const { path, rootSchema, uischema, uischemas } = control.value;
    const { original, projection } = boundary.value;
    const generate = () => {
      const generated = Generate.uiSchema(
        projection?.schema ?? original,
        path ? 'Group' : 'VerticalLayout',
        undefined,
        rootSchema,
      ) as GroupLayout;
      if (path) generated.label = objectTitle(control.value);
      if (projection) setGeneratedConditionalPositions(generated.elements, projection);
      return generated;
    };
    const next = findUISchema(
      uischemas ?? [],
      original,
      uischema.scope,
      path,
      generate,
      uischema,
      rootSchema,
    );
    return previous && isEqual(previous, next) ? previous : next;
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
