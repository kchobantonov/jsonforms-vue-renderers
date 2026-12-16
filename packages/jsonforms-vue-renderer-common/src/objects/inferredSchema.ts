import {
  deriveTypes,
  Generate,
  Resolve,
  type JsonSchema,
  type JsonSchema4,
  type UISchemaElement,
} from '@jsonforms/core';
import escapeRegExp from 'lodash/escapeRegExp';
import isEqual from 'lodash/isEqual';
import { ref, shallowRef, toRaw, watch } from 'vue';
import { requiresLiteralEditor } from './additionalPropertySchema';

const annotations = new Set([
  '$id',
  '$schema',
  '$comment',
  'description',
  'title',
  'default',
  'examples',
]);

export function isUnrestrictedSchema(schema: JsonSchema | boolean | undefined) {
  return (
    schema === true ||
    (!!schema &&
      typeof schema === 'object' &&
      Object.keys(schema).every((key) => annotations.has(key)))
  );
}

function hasDynamicObjectRules(schema: JsonSchema, allowAdditionalProperties: unknown) {
  return (
    deriveTypes(schema).includes('object') &&
    (schema.additionalProperties !== undefined ||
      Object.keys(schema.patternProperties ?? {}).length > 0 ||
      allowAdditionalProperties === true)
  );
}

/** Keep dynamic property editing in the root object renderer. */
export function generateRootUISchema(
  schema: JsonSchema | boolean = {},
  allowAdditionalProperties?: unknown,
): UISchemaElement {
  const control: UISchemaElement = { type: 'Control', scope: '#' };
  if (typeof schema === 'boolean' || hasDynamicObjectRules(schema, allowAdditionalProperties))
    return control;
  const target = schema.$ref ? (Resolve.schema(schema, '#', schema) ?? schema) : schema;
  if (typeof target === 'boolean' || isUnrestrictedSchema(target)) return control;
  if (target !== schema && hasDynamicObjectRules(target, allowAdditionalProperties)) return control;
  return Generate.uiSchema(schema, undefined, undefined, schema);
}

function inferArrayItems(values: unknown[]): JsonSchema4 {
  const shapes = new Map<string, JsonSchema4>();
  values.forEach((value) => {
    const schema = inferSampleSchema(value);
    shapes.set(JSON.stringify(schema), schema);
  });
  const alternatives = [...shapes.values()];
  if (alternatives.length <= 1) return alternatives[0] ?? {};

  // Core groups array samples by shape. Whole numbers match the number group,
  // and samples with extra properties can also match a narrower object group.
  const domains = alternatives.map(({ type }) => (type === 'integer' ? 'number' : type));
  const mayOverlap = domains.includes(undefined) || new Set(domains).size < domains.length;
  return mayOverlap ? { anyOf: alternatives } : { oneOf: alternatives };
}

function inferObjectSchema(data: object): JsonSchema4 {
  const properties: Array<[string, JsonSchema4]> = [];
  const patterns: Array<[string, JsonSchema4]> = [];
  for (const [name, value] of Object.entries(data)) {
    const schema = inferSampleSchema(value);
    // A name that cannot be delegated through a core data path needs the
    // existing isolated property editor. Match that name exactly.
    if (requiresLiteralEditor(name)) patterns.push(['^' + escapeRegExp(name) + '$', schema]);
    else properties.push([name, schema]);
  }
  const required = Object.keys(data);
  return {
    type: 'object',
    properties: Object.fromEntries(properties),
    additionalProperties: true,
    ...(patterns.length ? { patternProperties: Object.fromEntries(patterns) } : {}),
    ...(required.length ? { required } : {}),
  };
}

function inferSampleSchema(sample: unknown): JsonSchema4 {
  if (Array.isArray(sample)) return { type: 'array', items: inferArrayItems(sample) };
  if (sample !== null && typeof sample === 'object') return inferObjectSchema(sample);
  return Generate.jsonSchema(sample) as JsonSchema4;
}

/** Refresh inference on external data replacement while preserving the editor's current schema. */
export function useInferredJsonSchema(
  authoredSchema: () => JsonSchema | null | undefined,
  externalData: () => unknown,
) {
  const formData = ref(externalData());
  const inferred = shallowRef<JsonSchema>();
  const noEcho = Symbol('no matching form data echo');
  let outgoing: unknown = noEcho;

  function updateInferredSchema() {
    const current = toRaw(formData.value);
    const next = current === undefined ? undefined : inferSampleSchema(current);
    if (!isEqual(inferred.value, next)) inferred.value = next;
  }

  watch(
    [authoredSchema, externalData],
    ([schema, data], [before, previousData]) => {
      // Preserve the inferred schema across serialized host echoes. An
      // authored form can accept equal replacements carrying new row identities.
      const echo = schema == null && outgoing !== noEcho && isEqual(toRaw(data), outgoing);
      if (!echo && !Object.is(data, previousData)) {
        outgoing = noEcho;
        formData.value = data;
      }
      if (schema != null) {
        inferred.value = undefined;
        return;
      }
      if (before == null && echo) return;
      updateInferredSchema();
    },
    { immediate: true },
  );

  return {
    inferred,
    formData,
    recordFormData(data: unknown) {
      outgoing = toRaw(data);
      formData.value = data;
    },
  };
}
