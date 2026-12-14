import {
  isControl,
  isLayout,
  toDataPathSegments,
  type JsonSchema,
  type Layout,
  type UISchemaElement,
} from '@jsonforms/core';
import isPlainObject from 'lodash/isPlainObject';
import { computed } from 'vue';

export function useOneOfEnclosing(getSchema: () => JsonSchema) {
  const schema = computed<JsonSchema>(() => {
    const { properties, required } = getSchema();
    return { type: 'object', properties, required } as JsonSchema;
  });
  const fields = computed(() => Object.keys(schema.value.properties ?? {}));
  const layout = computed<Layout | undefined>(() => {
    if (fields.value.length === 0) return undefined;
    return {
      type: 'VerticalLayout',
      elements: fields.value.map((field) => ({
        type: 'Control',
        scope: `#/properties/${field.replace(/~/g, '~0').replace(/\//g, '~1')}`,
      })),
    };
  });

  function containsOnlyEnclosingFields(value: unknown) {
    return (
      value === undefined ||
      (isPlainObject(value) &&
        Object.keys(value as object).every((key) => fields.value.includes(key)))
    );
  }

  function withoutEnclosingFields(element: UISchemaElement): UISchemaElement {
    if (!isLayout(element) || fields.value.length === 0) return element;
    return {
      ...element,
      elements: element.elements
        .filter(
          (child) =>
            !isControl(child) || !fields.value.includes(toDataPathSegments(child.scope)[0]),
        )
        .map(withoutEnclosingFields),
    } as Layout;
  }

  return { schema, layout, containsOnlyEnclosingFields, withoutEnclosingFields };
}
