export type SchemaObject = Record<string, unknown>;

export function isSchemaObject(value: unknown): value is SchemaObject {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

const maps = new Set([
  'properties',
  'patternProperties',
  'definitions',
  '$defs',
  'dependentSchemas',
  'dependencies',
]);
const values = new Set([
  'items',
  'prefixItems',
  'additionalItems',
  'additionalProperties',
  'unevaluatedItems',
  'unevaluatedProperties',
  'propertyNames',
  'contains',
  'if',
  'then',
  'else',
  'not',
  'allOf',
  'anyOf',
  'oneOf',
  'contentSchema',
]);

/** Visit schema-valued children only. Annotation and validation data stay opaque. */
export function mapSchemaChildren(
  source: SchemaObject,
  visit: (child: SchemaObject, path: string[]) => SchemaObject,
): SchemaObject {
  const child = (value: unknown, path: string[]) =>
    isSchemaObject(value) ? visit(value, path) : value;
  return Object.fromEntries(
    Object.entries(source).map(([key, value]) => {
      if (maps.has(key) && isSchemaObject(value)) {
        return [
          key,
          Object.fromEntries(
            Object.entries(value).map(([name, entry]) => [name, child(entry, [key, name])]),
          ),
        ];
      }
      if (!values.has(key)) return [key, value];
      return [
        key,
        Array.isArray(value)
          ? value.map((entry, index) => child(entry, [key, String(index)]))
          : child(value, [key]),
      ];
    }),
  );
}
