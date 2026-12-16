import {
  isControl,
  isLayout,
  toDataPathSegments,
  type JsonSchema,
  type Layout,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import isPlainObject from 'lodash/isPlainObject';
import { computed } from 'vue';
import { withReferenceProperties } from './branchReference';
import { branchDiscriminatorKeys } from './choiceCards';

export function useReferencedEnclosingSchema(
  getControl: () => { schema: JsonSchema; rootSchema: JsonSchema },
  getAuthored: () => JsonSchema | undefined,
) {
  const form = useJsonForms();
  return computed<JsonSchema>(() => {
    const { schema, rootSchema } = getControl();
    return withReferenceProperties(schema, getAuthored(), rootSchema, form.core?.ajv);
  });
}

export function useOneOfEnclosing(
  getSchema: () => JsonSchema,
  getBranches: () => JsonSchema[] = () => [],
) {
  const schema = computed<JsonSchema>(() => {
    const { properties, required } = getSchema();
    const discriminators = branchDiscriminatorKeys(getBranches());
    if (!discriminators.length) return { type: 'object', properties, required } as JsonSchema;
    const enclosing = (key: string) => !discriminators.includes(key);
    return {
      type: 'object',
      properties:
        properties &&
        Object.fromEntries(Object.entries(properties).filter(([key]) => enclosing(key))),
      required: required?.filter(enclosing),
    } as JsonSchema;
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
