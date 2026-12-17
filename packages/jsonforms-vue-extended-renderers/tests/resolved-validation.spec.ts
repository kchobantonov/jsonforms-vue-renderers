// @vitest-environment jsdom
import { rankWith, uiTypeIs, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { JsonForms, rendererProps, useJsonFormsControl } from '@jsonforms/vue';
import { flushPromises, mount } from '@vue/test-utils';
import Ajv2020 from 'ajv/dist/2020';
import { defineComponent, h, markRaw, ref, shallowReactive, toRaw } from 'vue';
import { expect, it, vi } from 'vitest';
import { createAjv } from '../src/core/validate';
import type { ActionEvent, FormContext, JsonFormsProps } from '../src/core/types';
import { UIDiagnosticKey, usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
import { useResolvedJsonForms } from '../src/webcomponent/useResolvedJsonForms';

it('reports a missing action callback once until the host supplies a callback', async () => {
  const state: JsonFormsProps = { data: { status: 'Idle' }, renderers: [] };
  const report = vi.fn();
  const element = { type: 'Button' };
  let callback: ActionEvent['callback'];
  let fireAction!: NonNullable<FormContext['fireActionEvent']>;
  const wrapper = mount(
    defineComponent(() => {
      const host = useResolvedJsonForms<FormContext>({
        state: () => state,
        emit: (...event) => {
          if (event[0] === 'handle-action') event[1].callback = callback;
        },
        createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
      });
      fireAction = host.context.value.fireActionEvent!;
      return () => h('button');
    }),
    { global: { provide: { [UIDiagnosticKey]: report } } },
  );
  try {
    const trigger = () => fireAction('save', {}, wrapper.element, element);
    await trigger();
    await trigger();
    expect(report).toHaveBeenCalledExactlyOnceWith({
      code: 'action.unhandled',
      message: 'The host did not register a callback for this action.',
      severity: 'warning',
      details: { action: 'save', element: 'Button' },
    });

    const rejection = new Error('Callback rejected');
    callback = vi.fn().mockRejectedValue(rejection);
    await expect(trigger()).rejects.toBe(rejection);
    expect(callback).toHaveBeenCalledOnce();
    expect(report).toHaveBeenCalledOnce();

    callback = undefined;
    await trigger();
    expect(report).toHaveBeenCalledTimes(2);
  } finally {
    wrapper.unmount();
  }
});

it('publishes combined validity from a direct Vue form as editor state changes', async () => {
  const blocked = ref(false);
  const renderer = defineComponent(() => {
    usePendingEdits().register({ isBlocked: () => blocked.value, cancel: () => {} });
    return () => null;
  });
  const state = shallowReactive<JsonFormsProps>({
    schema: { type: 'string', minLength: 2 },
    uischema: { type: 'Control', scope: '#' } as ControlElement,
    data: 'initial',
    renderers: [{ tester: rankWith(2, uiTypeIs('Control')), renderer }],
  });
  const onValidityChange = vi.fn();
  const emit = vi.fn();
  let readContext!: () => FormContext;
  const wrapper = mount(
    defineComponent(() => {
      const host = useResolvedJsonForms({
        state: () => state,
        emit,
        createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
        onValidityChange,
      });
      readContext = () => host.context.value;
      return () =>
        h(JsonForms, { ...host.properties.value, ref: host.formInstance, onChange: host.onChange });
    }),
  );
  try {
    await flushPromises();
    expect(onValidityChange).toHaveBeenCalledOnce();
    expect(onValidityChange.mock.lastCall?.[0]).toMatchObject({ current: true, valid: true });
    emit.mockClear();
    blocked.value = true;
    await flushPromises();
    expect(onValidityChange.mock.lastCall?.[0]).toMatchObject({ pending: true, valid: false });
    expect(emit).not.toHaveBeenCalled();
    blocked.value = false;
    state.data = 'x';
    await flushPromises();
    expect(onValidityChange.mock.lastCall?.[0]).toMatchObject({
      pending: false,
      errors: [{ keyword: 'minLength' }],
      additionalErrors: [],
      valid: false,
    });
    onValidityChange.mockClear();
    state.validationMode = 'ValidateAndHide';
    await flushPromises();
    expect(onValidityChange.mock.lastCall?.[0]).toMatchObject({
      current: true,
      valid: false,
      errors: [{ keyword: 'minLength' }],
    });
    state.additionalErrors = [{ keyword: 'server', instancePath: '', schemaPath: '', params: {} }];
    await flushPromises();
    expect(readContext()).toMatchObject({
      errors: [{ keyword: 'minLength' }],
      additionalErrors: [{ keyword: 'server' }],
    });
  } finally {
    wrapper.unmount();
  }
});

it('preserves authored IDs on an explicit validator without replacing host registrations', async () => {
  const ajv = markRaw(new Ajv2020({ strict: false, allErrors: true }));
  const state = shallowReactive({
    ajv,
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $id: '/',
      type: 'array',
      prefixItems: [{ type: 'string' }],
      items: false,
    } as unknown as JsonSchema,
  });
  let host!: ReturnType<typeof useResolvedJsonForms>;
  const wrapper = mount(
    defineComponent(() => {
      host = useResolvedJsonForms({
        state: () => state,
        emit: () => undefined,
        createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
      });
      return () => h('div');
    }),
  );
  try {
    await flushPromises();
    expect(host.properties.value.ajv).toBe(ajv);
    const compile = ajv.compile(host.properties.value.schema!);
    expect(ajv.getSchema('/')).toBe(compile);
    expect(compile(['kept'])).toBe(true);
    expect(compile(['kept', 4])).toBe(false);
    expect(compile.errors?.[0]?.keyword).toBe('items');

    state.schema = { ...state.schema, $id: 'https://example.invalid/bookings' } as JsonSchema;
    await flushPromises();
    expect(ajv.getSchema('/')).toBe(compile);
    expect(ajv.getSchema('https://example.invalid/bookings')).toBeUndefined();
    const replacement = ajv.compile(host.properties.value.schema!);
    expect(ajv.getSchema('https://example.invalid/bookings')).toBe(replacement);
    const item = ajv.compile({ $ref: 'https://example.invalid/bookings#/prefixItems/0' });
    expect(item('text')).toBe(true);
    expect(item(1)).toBe(false);
  } finally {
    wrapper.unmount();
  }
});

it('refreshes inferred schema on external data and preserves explicit schema and edit echoes', async () => {
  const state = shallowReactive<JsonFormsProps>({ data: undefined, renderers: [] });
  let host!: ReturnType<typeof useResolvedJsonForms>;
  const wrapper = mount(
    defineComponent(() => {
      host = useResolvedJsonForms({
        state: () => state,
        emit: () => undefined,
        createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
      });
      return () => h('div');
    }),
  );
  const form = () => host.properties.value;
  try {
    expect(form().data).toBeUndefined();
    expect(form().schema).toBeUndefined();
    state.data = { note: 'First' };
    await flushPromises();
    const initial = form().schema;
    expect(initial?.type).toBe('object');
    const edited = { ...state.data, local: 'Second' };
    host.onChange({ data: edited, errors: [] });
    state.data = edited;
    await flushPromises();
    expect(form().schema).toBe(initial);
    state.data = [1, 'second'];
    await flushPromises();
    expect(form().schema).toMatchObject({ type: 'array' });
    expect(form().ajv!.compile(form().schema!)(state.data)).toBe(true);
    for (const schema of [false, true, {}]) {
      state.schema = schema as JsonSchema;
      await flushPromises();
      state.data = 'replacement';
      await flushPromises();
      expect(form().schema).toEqual(schema);
      expect(form().ajv!.compile(form().schema!)(state.data)).toBe(schema !== false);
    }
    state.schema = undefined;
    state.data = null;
    await flushPromises();
    expect(form().schema).toEqual({ type: 'null' });
    state.data = undefined;
    await flushPromises();
    expect(form().schema).toBeUndefined();
    expect(form().ajv!.getSchema('/')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

it.each(['item.json', 'nested/item.json', 'back-reference.json'])(
  'renders supplied resource %s after validator replacement and validates with the authored schema',
  async (resource) => {
    const base = 'https://example.test/forms/';
    const reference = base + resource;
    const backReference = resource === 'back-reference.json';
    const limits: JsonSchema = { type: 'string', minLength: 3 };
    const schema: JsonSchema = {
      ...(backReference ? { $id: base + 'root.json', definitions: { limits } } : {}),
      type: 'object',
      properties: { name: { $ref: reference } },
    };
    const uischema = { type: 'Control', scope: '#/properties/name' } as ControlElement;
    const state = shallowReactive<JsonFormsProps>({
      schema,
      data: { name: 'original' },
      uischema,
      renderers: [
        {
          tester: rankWith(2, uiTypeIs('Control')),
          renderer: defineComponent({
            props: rendererProps<ControlElement>(),
            setup(props) {
              const { control, handleChange } = useJsonFormsControl(props);
              return () =>
                h('input', {
                  value: control.value.data,
                  'data-constraint': control.value.schema.minLength,
                  onInput: (event: Event) =>
                    handleChange(control.value.path, (event.target as HTMLInputElement).value),
                });
            },
          }),
        },
      ],
    });
    const events = vi.fn();
    const wrapped = mount(
      defineComponent(() => {
        const host = useResolvedJsonForms({
          state: () => state,
          emit: events,
          createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
        });
        return () =>
          host.resolvedSchema.error
            ? h('div', { role: 'alert' }, host.resolvedSchema.error)
            : h(JsonForms, { ...host.properties.value, onChange: host.onChange });
      }),
    );
    try {
      expect(wrapped.get('[role="alert"]').text()).toContain(reference);
      expect(events).not.toHaveBeenCalled();
      const validator = createAjv(undefined, { addUsedSchema: backReference });
      if (backReference) {
        validator.addSchema({ $id: reference, $ref: 'root.json#/definitions/limits' });
      } else if (resource.startsWith('nested/')) {
        validator.addSchema({ $id: base + 'limits.json', ...limits });
        validator.addSchema({
          $id: base + 'parent.json',
          definitions: { item: { $id: resource, $ref: '../limits.json' } },
        });
      } else {
        validator.addSchema({ $id: reference, ...limits });
      }
      const compile = vi.spyOn(validator, 'compile');
      state.ajv = validator;
      await flushPromises();
      const input = wrapped.get('input');
      expect(input.attributes('data-constraint')).toBe('3');
      const compiled = compile.mock.calls.map(([candidate]) => candidate);
      expect(compiled).toContain(schema);
      expect(compiled.some((candidate) => candidate !== schema)).toBe(false);
      await input.setValue('x');
      await flushPromises();
      expect(events.mock.lastCall).toMatchObject([
        'change',
        {
          data: { name: 'x' },
          errors: [
            {
              instancePath: '/name',
              schemaPath: backReference
                ? 'root.json#/definitions/limits/minLength'
                : reference + '/minLength',
            },
          ],
        },
      ]);
      expect(schema.properties?.name).toEqual({ $ref: reference });
    } finally {
      wrapped.unmount();
    }
  },
);

it('uses an explicit schema URL as the base for relative supplied resources', async () => {
  const schema: JsonSchema = { type: 'object', properties: { name: { $ref: 'item.json' } } };
  const validator = createAjv().addSchema({
    $id: 'https://example.test/forms/item.json',
    type: 'string',
  });
  const state = shallowReactive<JsonFormsProps>({
    schema,
    schemaUrl: 'https://example.test/forms/root.json',
    ajv: validator,
  });
  let host!: ReturnType<typeof useResolvedJsonForms>;
  const view = mount(
    defineComponent(() => {
      host = useResolvedJsonForms({
        state: () => ({ ...state, data: { name: 'value' }, renderers: [] }),
        emit: vi.fn(),
        createAjv: (i18n, dialect) => createAjv(i18n, undefined, dialect),
      });
      return () => null;
    }),
  );
  try {
    expect(host.resolvedSchema.error).toBeUndefined();
    expect(host.properties.value.schema).toMatchObject({ $id: state.schemaUrl });
    expect(host.resolvedSchema.schema?.properties?.name).toEqual({
      $ref: '#/definitions/jsonformsExternal0',
    });
    expect(schema).not.toHaveProperty('$id');

    state.schemaUrl = 'invalid-base';
    state.i18n = {
      locale: 'bg',
      translate: (id, fallback) =>
        id === 'ResolvedJsonForms.resolve_schema_error_title' ? 'Грешка в схемата' : fallback,
    };
    await flushPromises();
    expect(toRaw(host.resolvedSchema.schema)).toBe(schema);
    expect(host.resolvedSchema.error).toContain('item.json');
    expect(host.errorTitle.value).toBe('Грешка в схемата');
  } finally {
    view.unmount();
  }
});
