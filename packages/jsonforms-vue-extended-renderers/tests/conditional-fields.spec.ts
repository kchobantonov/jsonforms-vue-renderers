// @vitest-environment jsdom
import {
  Resolve,
  rankWith,
  uiTypeIs,
  type ControlElement,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  JsonForms,
  rendererProps,
  useJsonFormsControlWithDetail,
} from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { defineComponent, h, markRaw } from 'vue';
import { expect, it, vi } from 'vitest';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import { createAjv } from '../src/core/validate';
import {
  conditionalChildIndex,
  conditionalFieldActive,
  createConditionalProjector,
  hasConditionalFields,
  projectConditionalLayout,
  UIDiagnosticKey,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { toNamedElements } from '../src/core/template';
import Horizontal from '../src/renderers/HorizontalColumnsRenderer.vue';
import { withConditionalFields } from '../src/util/conditionalRenderers';

import { isConditionalObjectControl } from '../src/util/useConditionalFields';
import { useObjectDetail } from '../src/util/useObjectDetail';

it('projects branch constraints with the host validator without mutating live data', () => {
  const root = {
    type: 'object',
    properties: { note: { type: 'string', maxLength: 10 }, kind: { type: 'string' } },
    definitions: {
      condition: { properties: { kind: { default: 'business', const: 'business' } } },
    },
    if: { $ref: '#/definitions/condition' },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional keyword.
    then: { properties: { tax: { type: 'string' }, note: { minLength: 3 } }, required: ['note'] },
    else: { properties: { reason: { type: 'string' } } },
  } as JsonSchema;
  const ajv = createAjv(undefined, { useDefaults: true });
  const project = createConditionalProjector();
  const value = { note: 'Original' };
  const active = project(root, root, ajv, value);
  expect(value).toEqual({ note: 'Original' });
  expect([...active.known]).toEqual(['note', 'kind', 'tax', 'reason']);
  expect(active.schema.required).toEqual(['note']);
  expect(active.schema.properties?.note).toMatchObject({
    allOf: [{ type: 'string', maxLength: 10 }, { minLength: 3 }],
  });
  const elseBranch = project(root, root, ajv, { ...value, kind: 'personal' });
  expect(Object.keys(elseBranch.schema.properties ?? {})).toEqual(['note', 'kind', 'reason']);
  expect(elseBranch.schema.required).toEqual([]);
  expect(project(root, root, ajv, { kind: 'personal', note: 'Another' })).toBe(elseBranch);
  expect(root.properties).not.toHaveProperty('tax');
});

it('includes dependent fields on key presence and diagnoses unresolvable conditions', () => {
  const root = {
    type: 'object',
    dependencies: {
      present: { properties: { child: { type: 'string' } } },
      choice: ['requiredName'],
    },
    allOf: [{ $ref: '#/definitions/missing' }, { properties: { stable: {} } }],
    if: { $ref: '#/definitions/missing-condition' },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional keyword.
    then: { properties: { misplaced: {} } },
    else: { properties: { alsoMisplaced: {} } },
  } as JsonSchema;
  const projection = createConditionalProjector()(root, root, createAjv(), {
    present: false,
    choice: null,
  });
  expect(hasConditionalFields(root, root)).toBe(true);
  expect(Object.keys(projection.schema.properties ?? {})).toEqual(['stable', 'child']);
  expect(projection.schema.required).toEqual(['requiredName']);
  expect(projection.diagnostics).toEqual([
    'conditional.referenceFailed',
    'conditional.evaluationFailed',
  ]);
  expect(hasConditionalFields({ allOf: [{ minProperties: 1 }] }, {})).toBe(false);
});

it('ignores a condition with no branches even when another clause contributes fields', () => {
  const schema: JsonSchema = {
    type: 'object',
    allOf: [
      { if: { $ref: '#/definitions/unusedCondition' } },
      { properties: { stable: { type: 'string' } }, required: ['stable'] },
    ],
  };
  const projection = createConditionalProjector()(schema, schema, createAjv(), {});
  expect(projection.schema.properties).toEqual({ stable: { type: 'string' } });
  expect(projection.schema.required).toEqual(['stable']);
  expect(projection.diagnostics).toEqual([]);
});

it('reuses immutable reference discovery while applying current branch constraints', () => {
  const { expected } = behavior.find(({ id }) => id === 'conditional-layout-static-work')!;
  const branch = {
    if: { required: ['kind'], properties: { kind: { const: 'business' } } },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional keyword.
    then: { required: ['note'], properties: { note: { type: 'string', minLength: 4 } } },
    else: { properties: { note: { type: 'string', maxLength: 12 } } },
  };
  const schema: JsonSchema = { type: 'object', allOf: [{ $ref: '#/definitions/branch' }] };
  const root = { definitions: { branch, plain: { minProperties: 1 } } } as JsonSchema;
  const plain = { allOf: [{ $ref: '#/definitions/plain' }] };
  const resolve = vi.spyOn(Resolve, 'schema');
  const ajv = createAjv();
  const project = createConditionalProjector();
  try {
    expect(hasConditionalFields(plain, root)).toBe(false);
    const discoveryCalls = resolve.mock.calls.length;
    expect(discoveryCalls).toBeGreaterThan(0);
    expect(hasConditionalFields(plain, root)).toBe(false);
    expect(resolve.mock.calls.length === discoveryCalls).toBe(
      expected.repeatDiscoveryAvoidsAnotherImmutableTraversal,
    );

    expect(hasConditionalFields(schema, root)).toBe(true);
    const first = project(schema, root, ajv, { kind: 'business', note: 'first' });
    const projectionCalls = resolve.mock.calls.length;
    const edited = project(schema, root, ajv, { kind: 'business', note: 'edited' });
    expect(edited === first).toBe(expected.unchangedPresentationAvoidsFullRebuild);
    expect(resolve).toHaveBeenCalledTimes(projectionCalls);

    const alternate = project(schema, root, ajv, { kind: 'personal', note: 'edited' });
    expect(Object.keys(alternate.schema.properties ?? {})).toEqual(
      Object.keys(edited.schema.properties ?? {}),
    );
    expect(edited.schema.required).toEqual(['note']);
    expect(edited.schema.properties?.note).toEqual(branch.then.properties.note);
    expect(alternate.schema.required).toEqual([]);
    expect(alternate.schema.properties?.note).toEqual(branch.else.properties.note);

    const replacement = { definitions: { branch: { minProperties: 1 } } };
    expect(hasConditionalFields(schema, replacement)).toBe(false);
    expect(resolve.mock.calls.length > projectionCalls).toBe(
      expected.schemaReplacementInvalidatesDiscovery,
    );
  } finally {
    resolve.mockRestore();
  }
});

it('terminates cyclic discovery and preserves fields declared after the cycle', () => {
  const reference = { $ref: '#/definitions/Cycle' };
  const root = {
    type: 'object',
    allOf: [reference],
    definitions: {
      Cycle: {
        allOf: [
          reference,
          {
            if: { required: ['kind'] },
            // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional branch
            then: { properties: { note: { type: 'string' } } },
          },
        ],
      },
    },
  } as JsonSchema;
  expect(hasConditionalFields(root, root)).toBe(true);
  const ajv = createAjv();
  const project = createConditionalProjector();
  const before = project(root, root, ajv, {});
  expect([...before.known]).toEqual(['note']);
  expect(before.schema.properties).toEqual({});
  expect(project(root, root, ajv, { kind: 'business' }).schema.properties).toEqual({
    note: { type: 'string' },
  });
});

it('uses the published reference context without sharing discovery between roots', () => {
  const { input, expected } = behavior.find(
    ({ id }) => id === 'conditional-discovery-reference-context',
  )!;
  const schema = input.schema as JsonSchema;
  const roots = input.roots as JsonSchema[];
  const resolve = vi.spyOn(Resolve, 'schema');
  try {
    expect(roots.map((root) => hasConditionalFields(schema, root))).toEqual(
      expected.discoveryByRoot,
    );
    const resolved = resolve.mock.calls.length;
    expect(resolved).toBeGreaterThanOrEqual(roots.length);
    expect(roots.map((root) => hasConditionalFields(schema, root))).toEqual(
      expected.discoveryByRoot,
    );
    expect(resolve.mock.calls.length === resolved).toBe(
      expected.completedSearchCachedPerSchemaAndRoot,
    );
    const missing: JsonSchema = { ...schema, properties: { base: { type: 'string' } } };
    const result = createConditionalProjector()(missing, {}, createAjv(), {});
    expect(result.schema.properties).toEqual(missing.properties);
    expect(result.diagnostics.includes('conditional.referenceFailed')).toBe(
      expected.missingReferenceReportedWithoutLosingBaseFields,
    );
  } finally {
    resolve.mockRestore();
  }
});

it('keeps conditional predicate work at the layout owner and skips it when disabled', async () => {
  const { input, expected } = behavior.find(({ id }) => id === 'conditional-layout-local-opt-out')!;
  const enabled = behavior.find(({ id }) => id === 'conditional-layout-nested-opt-out-ignored')!;
  const probe = vi.fn(() => false);
  const ajv = createAjv();
  ajv.addKeyword({ keyword: 'projectionProbe', validate: probe });
  const schema = {
    type: 'object',
    properties: { base: { type: 'string' } },
    if: { projectionProbe: true },
    // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional branch
    then: { properties: { branch: { type: 'string' } }, required: ['base'] },
  } as JsonSchema;
  const field = defineComponent({
    props: rendererProps<ControlElement>(),
    setup: (props) => () => h('div', { 'data-field': props.uischema.scope }),
  });
  const authored = structuredClone(input.uischema) as UISchemaElement & {
    elements: { elements: { elements: ControlElement[] }[] }[];
  };
  const fields: ControlElement[] = [
    { type: 'Control', scope: '#/properties/base' },
    { type: 'Control', scope: '#/properties/branch' },
  ];
  authored.elements[0].elements[0].elements.push(...fields);
  const enabledLayout = structuredClone(enabled.input.uischema) as UISchemaElement & {
    elements: { elements: ControlElement[] }[];
  };
  enabledLayout.elements[0].elements.push(...fields);
  const form = mount(JsonForms, {
    props: {
      ajv,
      schema,
      uischema: authored,
      data: { base: 'First' },
      validationMode: 'NoValidation',
      config: { jsonformsExtended: { conditionalFields: input.global } },
      renderers: markRaw(
        withConditionalFields([
          ...[input.entryType, ...input.nestedLayouts!].map((type) => ({
            tester: rankWith(2, uiTypeIs(type!)),
            renderer: Horizontal,
          })),
          { tester: rankWith(1, uiTypeIs('Control')), renderer: field },
        ]),
      ),
    },
  });
  try {
    expect(expected.projectionEnabled).toBe(false);
    expect(expected.nestedLayoutsCannotReactivate).toBe(true);
    expect(form.findAll('[data-field]')).toHaveLength(2);
    expect(probe).not.toHaveBeenCalled();
    await form.setProps({
      uischema: enabledLayout,
      config: { jsonformsExtended: { conditionalFields: enabled.input.global } },
    });
    expect(form.findAll('[data-field]')).toHaveLength(
      enabled.expected.descendantOptionIgnored ? 1 : 2,
    );
    expect(enabled.expected.projectionEnabled).toBe(true);
    expect(probe.mock.calls.length === 1).toBe(enabled.expected.projectOnceAtOwner);
    await form.setProps({ data: { base: 'Second' } });
    expect(probe).toHaveBeenCalledTimes(2);
  } finally {
    form.unmount();
  }
});

it('retains authored layout occurrences and reserves explicit template addresses', () => {
  const child = { type: 'Control', scope: '#/properties/optional' };
  const retained = { type: 'Control', scope: '#/properties/retained', name: '0' };
  const layout = { type: 'Group', elements: [child, retained] };
  const projection = {
    schema: { properties: { retained: {} } },
    known: new Set(['optional', 'retained']),
    diagnostics: [],
  };
  const projected = projectConditionalLayout(layout, projection) as UISchemaElement & {
    elements: UISchemaElement[];
  };
  expect(projected.elements).toEqual([retained]);
  expect(conditionalChildIndex(projected.elements, 0)).toBe(1);
  expect(projectConditionalLayout(layout, projection)).toBe(projected);
  expect(conditionalFieldActive(child, projection)).toBe(false);
  const collisions: string[] = [];
  const addressed = toNamedElements(layout.elements, (code) => collisions.push(code));
  expect(addressed).toEqual([retained]);
  expect(collisions).toEqual(['template.childNameCollision']);
});

it('ranks and binds a custom whole-object editor against the authored schema', () => {
  const { schema, uischema, data } = behavior.find(
    ({ id }) => id === 'conditional-layout-whole-value-editor',
  )!.input as { schema: JsonSchema; uischema: UISchemaElement; data: unknown };
  const probe = defineComponent({
    props: rendererProps(),
    setup: (props) => () =>
      h('output', { 'data-conditional-probe': '' }, JSON.stringify(props.schema)),
  });
  const renderers = markRaw(
    withConditionalFields([
      { tester: rankWith(2, uiTypeIs('VerticalLayout')), renderer: Horizontal },
      {
        tester: rankWith(3, (ui, schema) => ui.options?.format === 'code' && 'if' in schema),
        renderer: probe,
      },
      {
        tester: rankWith(1, (ui) => ui.type === 'Control' && ui.options?.format !== 'code'),
        renderer: probe,
      },
    ]),
  );
  const form = mount(JsonForms, { props: { schema, uischema, data, renderers } });
  try {
    const outputs = form.findAll('[data-conditional-probe]');
    expect(outputs).toHaveLength(2);
    expect(JSON.parse(outputs[0].text()).properties).toHaveProperty('nickname');
    expect(JSON.parse(outputs[1].text())).toEqual(schema);
  } finally {
    form.unmount();
  }
});

it('resolves independent host forms at the same root path', () => {
  const { schema, uischema, data } = behavior.find(
    ({ id }) => id === 'conditional-layout-whole-value-editor',
  )!.input as {
    schema: JsonSchema;
    uischema: UISchemaElement & { elements: ControlElement[] };
    data: unknown;
  };
  const { outer, embeddedInner } = behavior.find(
    ({ id }) => id === 'conditional-layout-object-boundaries',
  )!.input.independentForms!;
  const probe = defineComponent({
    props: rendererProps<ControlElement>(),
    setup: (props) => () => h('output', { 'data-scope': props.uischema.scope }),
  });
  const base = [
    { tester: rankWith(2, uiTypeIs('VerticalLayout')), renderer: Horizontal },
    { tester: rankWith(1, uiTypeIs('Control')), renderer: probe },
  ];
  const children = uischema.elements.filter((child) => child.scope !== '#');
  const input = (settings: typeof outer) => ({
    schema,
    data,
    config: { jsonformsExtended: { conditionalFields: settings.global } },
    uischema: {
      ...uischema,
      options: { conditionalFields: settings.local },
      elements: children,
    },
  });
  const inner = defineComponent(
    () => () =>
      h('div', { 'data-embedded-form': '' }, [
        h(JsonForms, { ...input(embeddedInner), renderers: innerRegistry }),
      ]),
  );
  const innerRegistry = markRaw(withConditionalFields(base));
  const renderers = markRaw(
    withConditionalFields([
      ...base,
      { tester: rankWith(1, uiTypeIs('EmbeddedForm')), renderer: inner },
    ]),
  );
  const form = mount(JsonForms, {
    props: {
      ...input(outer),
      uischema: { ...input(outer).uischema, elements: [...children, { type: 'EmbeddedForm' }] },
      renderers,
    },
  });
  try {
    const innerView = form.get('[data-embedded-form]');
    expect(
      innerView.findAll('[data-scope]').map((output) => output.attributes('data-scope')),
    ).toEqual(['#/properties/nickname']);
    expect(form.findAll('[data-scope="#/properties/vat"]')).toHaveLength(1);
  } finally {
    form.unmount();
  }
});

const diagnosticOwnership = behavior.find(
  ({ id }) => id === 'conditional-projection-diagnostic-ownership',
)!;
it.each(diagnosticOwnership.input.entryPoints!)(
  'reports a failed condition once per %s and object path',
  async (entryPoint) => {
    const { input, expected } = diagnosticOwnership;
    const paths = input.independentObjectPaths!;
    const layoutOwnsProjection = entryPoint === 'object-context layout';
    const { schema: valueSchema } = behavior.find(
      ({ id }) => id === 'conditional-layout-whole-value-editor',
    )!.input as { schema: JsonSchema };
    const schema: JsonSchema = {
      type: 'object',
      properties: Object.fromEntries(paths.map((path) => [path, valueSchema])),
    };
    const ajv = createAjv();
    const compile = ajv.compile.bind(ajv);
    vi.spyOn(ajv, 'compile').mockImplementation((candidate, ...args) => {
      if (JSON.stringify(candidate) === JSON.stringify((valueSchema as { if?: JsonSchema }).if))
        throw new Error('Condition validator unavailable');
      return compile(candidate, ...args);
    });
    const report = vi.fn();
    const object = defineComponent({
      props: rendererProps<ControlElement>(),
      setup(props) {
        const { control } = useJsonFormsControlWithDetail(props);
        if (props.uischema.options?.layoutOwnsProjection) {
          return () =>
            h(DispatchRenderer, {
              ...props,
              path: control.value.path,
              schema: control.value.schema,
              uischema: props.uischema.options?.detail,
            });
        }
        const { detail, schema } = useObjectDetail(control);
        return () =>
          h(DispatchRenderer, {
            ...props,
            path: control.value.path,
            schema: schema.value,
            uischema: detail.value,
          });
      },
    });
    const field = defineComponent(() => () => h('span', 'Field'));
    const renderers = markRaw(
      withConditionalFields([
        { tester: rankWith(2, uiTypeIs('VerticalLayout')), renderer: Horizontal },
        {
          tester: rankWith(2, (ui) => ui.type === 'Control' && ui.options?.detail !== undefined),
          renderer: object,
        },
        { tester: rankWith(1, uiTypeIs('Control')), renderer: field },
      ]),
    );
    const inner = {
      type: 'Control',
      scope: '#',
      options: {
        conditionalFields: true,
        detail: {
          type: 'VerticalLayout',
          elements: [{ type: 'Control', scope: '#/properties/name' }],
        },
      },
    };
    const form = mount(JsonForms, {
      global: { provide: { [UIDiagnosticKey]: report } },
      props: {
        schema,
        ajv,
        renderers,
        data: { left: { kind: 'business' }, right: { kind: 'personal' } },
        uischema: {
          type: 'VerticalLayout',
          elements: paths.map((name) => ({
            type: 'Control',
            scope: '#/properties/' + name,
            options: {
              conditionalFields: layoutOwnsProjection ? undefined : true,
              layoutOwnsProjection,
              detail: {
                type: 'VerticalLayout',
                options: { conditionalFields: true },
                elements: [inner],
              },
            },
          })),
        },
      },
    });
    try {
      expect(form.text()).toBe('FieldField');
      expect(report.mock.calls.map(([diagnostic]) => diagnostic.code)).toEqual(
        paths.map(() => 'conditional.evaluationFailed'),
      );
      expect(expected.oneReportPerOwningProjection).toBe(true);
      expect(expected.independentPathsRetainSeparateFailures).toBe(true);
      await form.setProps({ data: { left: { kind: 'personal' }, right: { kind: 'business' } } });
      expect(report.mock.calls.length === paths.length).toBe(
        expected.reuseDoesNotRepeatVisibleMessagesOrCallbacks,
      );
    } finally {
      form.unmount();
    }
  },
);

it('selects the projected object editor only when composition and options permit it', () => {
  const node = {
    type: 'object',
    allOf: [{ $ref: '#/definitions/Branch' }],
    properties: { child: { $ref: '#' } },
    definitions: {
      Branch: {
        if: { required: ['child'] },
        // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional branch
        then: { properties: { name: { type: 'string' } } },
      },
    },
  } as JsonSchema;
  const control: ControlElement = { type: 'Control', scope: '#' };
  const enabled = { jsonformsExtended: { conditionalFields: true } };
  const matches = (options?: ControlElement['options'], config = enabled, schema = node) =>
    isConditionalObjectControl({ ...control, options }, schema, { rootSchema: schema, config });
  expect(matches()).toBe(true);
  expect(matches({ conditionalFields: false })).toBe(false);
  expect(
    matches({ conditionalFields: true }, { jsonformsExtended: { conditionalFields: false } }),
  ).toBe(true);
  expect(matches({ format: 'tabs' })).toBe(false);
  expect(matches({ variant: 'tab' })).toBe(false);
  expect(matches({ format: 'code' })).toBe(false);
  expect(matches({}, enabled, { ...node, oneOf: [{ type: 'object' }] })).toBe(false);
  expect(matches({}, enabled, { ...node, anyOf: [{ type: 'object' }] })).toBe(false);
  expect(matches({}, enabled, { type: 'object' })).toBe(false);
});
