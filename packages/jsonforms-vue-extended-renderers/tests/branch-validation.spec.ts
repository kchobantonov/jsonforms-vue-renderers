// @vitest-environment jsdom

import { flushPromises, mount } from '@vue/test-utils';
import { rankWith, uiTypeIs, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { JsonForms, rendererProps, useJsonFormsControl } from '@jsonforms/vue';
import { expect, it, vi } from 'vitest';
import { defineComponent, h, markRaw } from 'vue';
import CombinatorBranch from '../src/components/CombinatorBranch.vue';
import { createAjv } from '../src/core/validate';
import {
  branchErrors,
  branchValidator,
  fittingBranchIndex,
  mergeBranchErrors,
} from '@chobantonov/jsonforms-vue-renderer-common';

const schema: JsonSchema = {
  type: 'object',
  properties: {
    line: {
      anyOf: [
        { type: 'string', maxLength: 5 },
        { type: 'string', minLength: 3 },
      ],
    },
  },
};
const data = { line: 'Longer text' };

it('compiles only the displayed branch, honors both visibility modes, and keeps document events valid', async () => {
  const ajv = createAjv();
  const compile = vi.spyOn(ajv, 'compile');
  const first = schema.properties!.line.anyOf![0];
  const second = schema.properties!.line.anyOf![1];
  const Editor = defineComponent({
    props: rendererProps<ControlElement>(),
    setup(props) {
      const { control, handleChange } = useJsonFormsControl(props);
      return () =>
        h('input', {
          'aria-description': control.value.errors,
          value: control.value.data,
          onInput: (event: Event) =>
            handleChange(control.value.path, (event.target as HTMLInputElement).value),
        });
    },
  });
  const Branches = defineComponent({
    props: rendererProps(),
    setup(props) {
      return () =>
        h(CombinatorBranch, {
          schema: props.uischema.options?.selectSecond ? second : first,
          path: 'line',
          uischema: { type: 'Control', scope: '#' },
          validateActiveBranch: props.uischema.options?.validateActiveBranch,
        });
    },
  });
  const view = mount(JsonForms, {
    props: {
      schema,
      data,
      uischema: { type: 'Feedback', options: { validateActiveBranch: false } },
      i18n: { locale: 'en', translateError: (error) => error.keyword },
      ajv,
      renderers: markRaw([
        { tester: rankWith(1, uiTypeIs('Feedback')), renderer: Branches },
        { tester: rankWith(1, uiTypeIs('Control')), renderer: Editor },
      ]),
    },
  });
  const compiled = () => compile.mock.calls.map(([candidate]) => candidate);
  const options = (options: Record<string, boolean>) =>
    view.setProps({ uischema: { type: 'Feedback', options } });
  try {
    await flushPromises();
    expect(compiled()).toEqual([schema]);
    expect(view.get('input').attributes('aria-description')).toBe('');
    await options({ validateActiveBranch: true });
    expect(compiled()).toEqual([schema, first]);
    expect(view.get('input').attributes('aria-description')).toBe('maxLength');
    expect(view.emitted('change')?.at(-1)?.[0]).toMatchObject({ data, errors: [] });

    await view.setProps({ validationMode: 'ValidateAndHide' });
    expect(view.get('input').attributes('aria-description')).toBe('');
    await view.setProps({ validationMode: 'NoValidation' });
    expect(view.get('input').attributes('aria-description')).toBe('');
    await view.setProps({ validationMode: 'ValidateAndShow' });

    await options({ selectSecond: true });
    expect(compiled()).toContainEqual(second);
    expect(view.get('input').attributes('aria-description')).toBe('');
    const before = compile.mock.calls.length;
    await options({});
    expect(compile.mock.calls.length).toBe(before);
    expect(view.get('input').attributes('aria-description')).toBe('maxLength');

    await view.get('input').setValue('okay');
    await flushPromises();
    expect(view.emitted('change')?.at(-1)?.[0]).toMatchObject({
      data: { line: 'okay' },
      errors: [],
    });
    expect(view.get('input').attributes('aria-description')).toBe('');
  } finally {
    view.unmount();
  }
});

it('validates against local references without letting Ajv update form data', () => {
  const root: JsonSchema = { definitions: { short: { type: 'string', maxLength: 5 } } };
  const branch: JsonSchema = {
    type: 'object',
    properties: { value: { $ref: '#/definitions/short' }, defaulted: { default: 42 } },
  };
  const ajv = createAjv();
  const validate = branchValidator(ajv, branch, root)!;
  const value = { value: 'Longer text' };
  const errors = branchErrors(validate, value, 'examples.0/a~b');
  expect(branchValidator(ajv, branch, root)).toBe(validate);
  expect(errors).toMatchObject([{ keyword: 'maxLength', instancePath: '/examples/0~1a~0b/value' }]);
  expect(mergeBranchErrors(errors, [{ ...errors[0], schemaPath: '#/another/location' }])).toEqual(
    errors,
  );
  expect(value).toEqual({ value: 'Longer text' });
  expect(branchValidator(ajv, { $ref: '#/definitions/nonexistent' }, root)).toBeNull();
});

it('checks fitting alternatives without writing defaults to an unselected value', () => {
  const schema: JsonSchema = {
    type: 'object',
    properties: { name: { type: 'string' } },
    oneOf: [
      {
        properties: { kind: { const: 'email', default: 'email' }, email: { type: 'string' } },
        required: ['kind', 'email'],
      },
      {
        properties: {
          kind: { const: 'postal', default: 'postal' },
          street: { type: 'string', default: '' },
        },
        required: ['kind', 'street'],
      },
    ],
  };
  const ajv = createAjv();
  const unselected = { name: 'Contact' };
  expect(fittingBranchIndex(ajv, schema, schema, unselected)).toBe(-1);
  expect(unselected).toEqual({ name: 'Contact' });
  const mail = { name: 'Contact', street: 'Main Street' };
  expect(fittingBranchIndex(ajv, schema, schema, mail)).toBe(1);
  expect(mail).toEqual({ name: 'Contact', street: 'Main Street' });
});
