import { Resolve, type JsonSchema } from '@jsonforms/core';
import { expect, it, vi } from 'vitest';
import { createAjv } from '../src/core/validate';
import { monacoJsonContentSchema } from '../src/monaco/jsonContent';
import { schemaResourceView } from '../src/util/schemaResources';

const base = 'https://example.test/forms/root.json';
const nested = {
  $id: base,
  type: 'object',
  $defs: {
    'node/a~b': {
      $id: 'node.json',
      $anchor: 'node',
      type: 'object',
      properties: {
        child: { $ref: '#node' },
        count: { $ref: '#/$defs/count' },
      },
      $defs: { count: { type: 'integer' } },
      default: { $ref: 'literal default', $id: 'literal ID' },
    },
  },
  properties: { node: { $ref: 'node.json#node' } },
} as unknown as JsonSchema;

it('projects nested resource pointers and anchors without editing authored values', () => {
  const copy = structuredClone(nested);
  const view = schemaResourceView(nested, createAjv(undefined, undefined, 'draft-2020-12'));
  expect(view.unresolved).toEqual([]);
  const prefix = '#/$defs/node~1a~0b';
  expect(view.schema).toMatchObject({
    properties: { node: { $ref: prefix } },
    $defs: {
      'node/a~b': {
        properties: { child: { $ref: prefix }, count: { $ref: prefix + '/$defs/count' } },
        default: { $ref: 'literal default', $id: 'literal ID' },
      },
    },
  });
  expect(nested).toEqual(copy);
  const original = nested as Record<string, any>;
  expect(view.projected.get(original.$defs['node/a~b'])).toBe(
    (view.schema as Record<string, any>).$defs['node/a~b'],
  );
});

it('keeps ordinary pointers on the authored schema and indexes relative local IDs', () => {
  const ordinary: JsonSchema = {
    type: 'object',
    properties: { child: { $ref: '#' } },
  };
  const ajv = createAjv();
  expect(schemaResourceView(ordinary, ajv).schema).toBe(ordinary);
  const anonymous = {
    type: 'object',
    definitions: { item: { $id: 'item.json', type: 'string' } },
    properties: { item: { $ref: 'item.json' } },
  } as JsonSchema;
  expect(schemaResourceView(anonymous, ajv)).toMatchObject({
    unresolved: [],
    schema: { properties: { item: { $ref: '#/definitions/item' } } },
  });
});

it('bundles only the host-supplied external documents and their transitive dependencies', () => {
  const ajv = createAjv();
  const resource = 'https://example.test/forms/outer.json';
  const leaf = 'https://example.test/forms/leaf.json';
  ajv.addSchema({
    $id: resource,
    type: 'object',
    properties: { count: { $ref: 'leaf.json' } },
  });
  ajv.addSchema({ $id: leaf, type: 'integer', minimum: 1 });
  const root = {
    $id: base,
    type: 'object',
    definitions: { jsonformsExternal0: {} },
    properties: { supplied: { $ref: 'outer.json' } },
  } as JsonSchema;
  const view = schemaResourceView(root, ajv);
  expect(view.unresolved).toEqual([]);
  expect(view.schema).toMatchObject({
    properties: { supplied: { $ref: '#/definitions/jsonformsExternal1' } },
    definitions: {
      jsonformsExternal0: {},
      jsonformsExternal1: { properties: { count: { $ref: '#/definitions/jsonformsExternal2' } } },
      jsonformsExternal2: { type: 'integer', minimum: 1 },
    },
  });
  const validate = ajv.compile(root);
  expect(validate({ supplied: { count: 0 } })).toBe(false);
  expect(validate.errors?.[0]).toMatchObject({ schemaPath: 'leaf.json/minimum' });
  expect(ajv.getSchema(resource)).toBeDefined();
  expect(ajv.getSchema(leaf)).toBeDefined();
});

it('reports an unready host resource until its transitive dependency is registered', () => {
  const ajv = createAjv();
  const document = 'https://example.test/forms/import.json';
  const schema: JsonSchema = { $ref: document };
  ajv.addSchema({ $id: document, $ref: 'value.json' });
  expect(schemaResourceView(schema, ajv)).toMatchObject({ schema, unresolved: [document] });

  ajv.addSchema({ $id: 'https://example.test/forms/value.json', type: 'string' });
  expect(ajv.compile(schema)('kept')).toBe(true);
  expect(schemaResourceView(schema, ajv)).toMatchObject({
    unresolved: [],
    schema: {
      $ref: '#/definitions/jsonformsExternal0',
      definitions: {
        jsonformsExternal0: { $ref: '#/definitions/jsonformsExternal1' },
        jsonformsExternal1: { type: 'string' },
      },
    },
  });
});

it('uses the validator’s canonical base for a host-supplied nested resource', () => {
  const ajv = createAjv();
  const parent = 'https://example.test/forms/parent.json';
  const child = 'https://example.test/forms/nested/child.json';
  const types = 'https://example.test/forms/types.json';
  ajv.addSchema({
    $id: parent,
    definitions: {
      child: {
        $id: 'nested/child.json',
        type: 'object',
        properties: { count: { $ref: '../types.json' } },
      },
    },
  });
  ajv.addSchema({ $id: types, type: 'integer', minimum: 1 });
  const authored: JsonSchema = { type: 'object', properties: { child: { $ref: child } } };
  const validate = ajv.compile(authored);
  expect(validate({ child: { count: 2 } })).toBe(true);
  expect(validate({ child: { count: 0 } })).toBe(false);

  const view = schemaResourceView(authored, ajv);
  expect(view.unresolved).toEqual([]);
  expect(
    Resolve.schema(view.schema, '#/properties/child/properties/count', view.schema),
  ).toMatchObject({
    type: 'integer',
    minimum: 1,
  });
  expect(authored.properties?.child?.$ref).toBe(child);
});

it('projects an external resource that refers back to the active form schema', () => {
  const ajv = createAjv(undefined, { addUsedSchema: true });
  const resource = 'https://example.test/forms/recursive-branch.json';
  const root: JsonSchema = {
    $id: base,
    type: 'object',
    definitions: { label: { type: 'string', minLength: 2 } },
    properties: { branch: { $ref: resource } },
  };
  ajv.addSchema({
    $id: resource,
    type: 'object',
    properties: { label: { $ref: 'root.json#/definitions/label' }, child: { $ref: 'root.json' } },
  });

  const view = schemaResourceView(root, ajv);
  expect(ajv.getSchema(base)).toBeUndefined();
  expect(ajv.compile(root)({ branch: { label: 'Leaf', child: {} } })).toBe(true);
  expect(view.unresolved).toEqual([]);
  expect(view.schema).toMatchObject({
    properties: { branch: { $ref: '#/definitions/jsonformsExternal0' } },
    definitions: {
      jsonformsExternal0: {
        properties: { label: { $ref: '#/definitions/label' }, child: { $ref: '#' } },
      },
    },
  });
});

it('reports missing resources, anchors, pointers, and invalid URI escapes', () => {
  const ajv = createAjv();
  const lookup = vi.spyOn(ajv, 'getSchema');
  const source = {
    type: 'object',
    properties: {
      external: { $ref: 'https://example.test/missing.json' },
      relative: { $ref: 'missing.json' },
      anchor: { $ref: '#unknown' },
      pointer: { $ref: '#/definitions/unknown' },
      invalid: { $ref: '#/%ff' },
    },
  } as JsonSchema;
  const result = schemaResourceView(source, ajv);
  expect(result.schema).toBe(source);
  expect(result.unresolved).toEqual([
    'https://example.test/missing.json',
    'missing.json',
    '#unknown',
    '#/definitions/unknown',
    '#/%ff',
  ]);
  expect(lookup.mock.calls).toEqual([['https://example.test/missing.json'], ['missing.json']]);
});

it.each(['$dynamicRef', '$recursiveRef'])(
  'reports %s without treating the target as a static reference',
  (keyword) => {
    const ajv = createAjv(undefined, undefined, 'draft-2020-12');
    const schema = {
      type: 'object',
      properties: { node: { [keyword]: '#' } },
      default: { [keyword]: 'literal application data' },
    } as JsonSchema;

    const view = schemaResourceView(schema, ajv);
    expect(view.schema).toBe(schema);
    expect(view.unresolved).toEqual([]);
    expect(view.unsupported).toEqual([`${keyword}: #`]);
  },
);

it('leaves the outer editor available when only its embedded JSON uses a scoped reference', () => {
  const ajv = createAjv(undefined, undefined, 'draft-2020-12');
  const schema = {
    type: 'string',
    contentMediaType: 'application/json',
    contentSchema: { $dynamicRef: '#node' },
  } as JsonSchema;

  expect(schemaResourceView(schema, ajv).unsupported).toEqual([]);
  expect(monacoJsonContentSchema(schema, schema, ajv)).toBeUndefined();
});

it('uses Ajv’s URI bases for documents registered under relative keys and aliases', () => {
  const ajv = createAjv();
  ajv.addSchema({ type: 'integer' }, '/forms/value.json');
  ajv.addSchema(
    {
      $id: '/forms/relative.json',
      type: 'object',
      properties: { value: { $ref: 'value.json' } },
    },
    'alias.json',
  );
  const schema = {
    $id: '/home.json',
    type: 'object',
    properties: {
      named: { $ref: '/forms/relative.json' },
      alias: { $ref: 'alias.json' },
    },
  } as JsonSchema;
  const root = { ...schema, $id: undefined, properties: { alias: { $ref: 'alias.json' } } };
  expect(ajv.compile(root)({ alias: { value: 1 } })).toBe(true);
  expect(schemaResourceView(root, ajv)).toMatchObject({ unresolved: [] });
  const fromAbsolutePath = {
    ...schema,
    properties: {
      named: { $ref: '/forms/relative.json' },
      alias: { $ref: '/alias.json' },
    },
  };
  ajv.addSchema(ajv.getSchema('alias.json')!.schema, '/alias.json');
  expect(ajv.compile(fromAbsolutePath)({ named: { value: 1 }, alias: { value: 2 } })).toBe(true);
  expect(schemaResourceView(fromAbsolutePath, ajv)).toMatchObject({
    unresolved: [],
    schema: {
      properties: {
        named: { $ref: '#/definitions/jsonformsExternal0' },
        alias: { $ref: '#/definitions/jsonformsExternal0' },
      },
      definitions: {
        jsonformsExternal0: { properties: { value: { $ref: '#/definitions/jsonformsExternal1' } } },
        jsonformsExternal1: { type: 'integer' },
      },
    },
  });
});

it('keeps Boolean local targets and recognizes a Boolean document registered by the host', () => {
  const ajv = createAjv();
  const empty = 'https://example.test/empty.json';
  ajv.addSchema(false, empty);
  const schema = {
    type: 'object',
    definitions: { local: false },
    properties: { seeded: { $ref: empty }, local: { $ref: '#/definitions/local' } },
  } as unknown as JsonSchema;
  expect(schemaResourceView(schema, ajv)).toMatchObject({
    unresolved: [],
    schema: {
      definitions: { local: false, jsonformsExternal0: { not: {} } },
      properties: { seeded: { $ref: '#/definitions/jsonformsExternal0' } },
    },
  });
});

it.each(['draft-07', 'draft-2020-12'] as const)(
  'keeps source editing available in %s when an embedded reference is missing',
  (dialect) => {
    const ajv = createAjv(undefined, undefined, dialect);
    const schema = {
      $id: base,
      type: 'object',
      properties: {
        unavailable: {
          type: 'string',
          contentMediaType: 'application/json',
          contentSchema: { $ref: 'missing.json' },
        },
        usable: { $ref: 'editor.json' },
      },
      definitions: {
        editor: {
          $id: 'editor.json',
          type: 'string',
          contentMediaType: 'application/json',
          contentSchema: { $ref: '#/definitions/embedded' },
          definitions: { embedded: { type: 'object', required: ['host'] } },
        },
      },
    } as JsonSchema;
    const view = schemaResourceView(schema, ajv);

    expect(view.unresolved).toEqual([]);
    expect(view.schema.properties?.usable?.$ref).toBe('#/definitions/editor');
    expect(
      monacoJsonContentSchema(view.schema.properties!.unavailable, view.schema, ajv),
    ).toBeUndefined();
    const embedded = monacoJsonContentSchema(view.schema.definitions!.editor, view.schema, ajv);
    expect(Resolve.schema(embedded!, '#', embedded!)).toMatchObject({
      type: 'object',
      required: ['host'],
    });
    expect(ajv.compile(schema)({ unavailable: '{', usable: '{}' })).toBe(true);
  },
);
