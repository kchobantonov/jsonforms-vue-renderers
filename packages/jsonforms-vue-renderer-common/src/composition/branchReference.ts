import { Resolve, type JsonSchema } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import { intersectValueSchemas, ownsProperty } from '../objects/additionalPropertySchema';

export function withReferenceProperties(
  resolved: JsonSchema,
  authored: JsonSchema | undefined,
  rootSchema: JsonSchema,
  ajv?: Ajv,
): JsonSchema {
  if (!authored || ajv?.opts.ignoreKeywordsWithRef) return resolved;
  if (!authored.properties && !authored.required) return resolved;
  const fields = resolved.properties ?? {};
  const siblings = Object.entries(authored.properties ?? {});
  return {
    ...resolved,
    properties: {
      ...fields,
      ...Object.fromEntries(
        siblings.map(([name, field]) => [
          name,
          ownsProperty(fields, name)
            ? intersectValueSchemas([fields[name], field], rootSchema)
            : field,
        ]),
      ),
    },
    required: [...new Set([...(resolved.required ?? []), ...(authored.required ?? [])])],
  } as JsonSchema;
}

/** Project object fields for the branch editor. Validation uses the authored branch. */
export function resolveBranchReference(
  branch: JsonSchema,
  root: JsonSchema,
  ajv?: Ajv,
): JsonSchema {
  const target = branch.$ref && Resolve.schema(root, branch.$ref, root);
  if (!target) return branch;
  const schema = withReferenceProperties(target, branch, root, ajv);
  return { ...schema, title: branch.title ?? schema.title };
}
