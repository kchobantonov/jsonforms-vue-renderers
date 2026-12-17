import { isObjectRecord } from './actions';
import type { DemoExample } from './definitions';

const schemaChildren = [
  'items',
  'prefixItems',
  'additionalItems',
  'additionalProperties',
  'unevaluatedItems',
  'unevaluatedProperties',
  'allOf',
  'anyOf',
  'oneOf',
  'not',
  'if',
  'then',
  'else',
  'contains',
  'propertyNames',
];
const schemaMaps = ['properties', 'patternProperties', 'definitions', '$defs', 'dependentSchemas'];
const schemaMessageKinds = ['label', 'description'];
const uiMessageKinds = ['label', 'description', 'text', 'alt'];
const hasOwn = (node: object, key: string) => Object.prototype.hasOwnProperty.call(node, key);

function bindNodeKey(
  node: Record<string, unknown>,
  path: string,
  messages: ReadonlySet<string>,
  schema: boolean,
  choice: boolean,
) {
  if (hasOwn(node, 'i18n')) return;
  if (choice && hasOwn(node, 'const')) {
    // JSON Forms looks up a oneOf choice's full label key.
    const label = `${path}.label`;
    if (messages.has(label)) node.i18n = label;
    return;
  }
  const kinds = schema ? schemaMessageKinds : uiMessageKinds;
  if (kinds.some((kind) => messages.has(`${path}.${kind}`))) node.i18n = path;
}

function bindDocument<T>(
  source: T,
  root: string,
  messages: ReadonlySet<string>,
  schema: boolean,
): T {
  const children = schema ? schemaChildren : ['elements'];
  const maps = schema ? schemaMaps : [];

  function visit(value: unknown, path: string, choice = false): unknown {
    if (Array.isArray(value))
      return value.map((item, index) => visit(item, `${path}.${index}`, choice));
    if (!isObjectRecord(value)) return value;
    const node = { ...value };
    for (const key of children) {
      if (hasOwn(value, key)) node[key] = visit(value[key], `${path}.${key}`, key === 'oneOf');
    }
    for (const key of maps) {
      const entries = value[key];
      if (!isObjectRecord(entries)) continue;
      node[key] = Object.fromEntries(
        Object.entries(entries).map(([name, child]) => [
          name,
          visit(child, `${path}.${key}.${name}`),
        ]),
      );
    }
    bindNodeKey(node, path, messages, schema, choice);
    return node;
  }

  return visit(source, root) as T;
}

/** Bind generated catalog labels to exact document paths on demo-owned copies. */
export function bindPublishedTranslations(
  documents: Pick<DemoExample, 'schema' | 'uischema'>,
  translations?: Record<string, unknown>,
) {
  const messages = new Set(
    Object.values(translations ?? {})
      .filter(isObjectRecord)
      .flatMap(Object.keys),
  );
  const namespaces = new Set(
    [...messages].flatMap((key) => key.match(/^(spec[^.]+)\.(?:schema|ui)\./)?.[1] ?? []),
  );
  if (namespaces.size !== 1) return documents;
  const [namespace] = namespaces;
  return {
    schema: bindDocument(documents.schema, `${namespace}.schema`, messages, true),
    uischema: bindDocument(documents.uischema, `${namespace}.ui`, messages, false),
  };
}
