// @vitest-environment jsdom
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import type { ControlElement, JsonFormsSubStates, JsonSchema, LabelElement } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { h, reactive, ref } from 'vue';
import * as evaluator from '@chobantonov/jsonforms-vue-renderer-common';
import {
  compositeCellTester,
  labelSummaryText,
  tableColumns,
  useCompositeCellSummary,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('prefers a detail dialog for mixed values while preserving closed-choice and Label summary ranks', () => {
  const ui: ControlElement = { type: 'Control', scope: '#/properties/value' };
  const mixed: JsonSchema = { type: ['boolean', 'null'] };
  const closed: JsonSchema = { ...mixed, enum: [false, true, null] };
  expect(compositeCellTester(ui, mixed, { rootSchema: mixed })).toBe(6);
  expect(compositeCellTester(ui, closed, { rootSchema: closed })).toBe(1);
  expect(
    compositeCellTester({ ...ui, options: { summary: { type: 'Label' } } }, closed, {
      rootSchema: closed,
    }),
  ).toBe(30);
});

it.each(['inline', 'REGISTERED'])(
  'scopes a %s row-bound detail indicator to whole property names and displayable errors',
  async (mode) => {
    const propertyError = (name: string) => ({
      instancePath: `/rows/1/${name}`,
      schemaPath: '#/name',
      keyword: 'host',
      params: {},
      message: `Invalid ${name} from the host`,
    });
    const layout = {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/name' },
        { type: 'Control', scope: '#/properties/office.city' },
      ],
    };
    const form = reactive({
      uischemas: [
        {
          tester: (_schema: unknown, scope: string, path: string) =>
            scope === '#' && path === 'rows.1' ? 10 : -1,
          uischema: layout,
        },
      ],
      core: {
        errors: [propertyError('note'), propertyError('office/city')],
        additionalErrors: [] as ReturnType<typeof propertyError>[],
        validationMode: 'ValidateAndShow',
      },
    });
    const wrapper = mount(
      {
        setup() {
          const result = useCompositeCellSummary(
            ref({
              uischema: {
                type: 'Control',
                scope: '#',
                options: {
                  summary: { type: 'Label', text: 'Details' },
                  detail: mode === 'inline' ? layout : mode,
                },
              },
              schema: { type: 'object' },
              path: 'rows.1',
              data: { name: 'Name' },
              enabled: true,
              readonly: false,
              errors: '',
            }),
          );
          return () => h('div', result.detailErrors.value);
        },
      },
      { global: { provide: { jsonforms: form } } },
    );
    try {
      expect(wrapper.text()).toBe('');
      form.core.errors = [propertyError('office.city')];
      await wrapper.vm.$nextTick();
      expect(wrapper.text()).toBe('Invalid office.city from the host');

      form.core.additionalErrors = [propertyError('name')];
      for (const mode of ['ValidateAndHide', 'NoValidation']) {
        form.core.validationMode = mode;
        await wrapper.vm.$nextTick();
        expect(wrapper.text()).toBe('Invalid name from the host');
      }
    } finally {
      wrapper.unmount();
    }
  },
);

it('derives filter text from the published summary-search vector and follows the same access gate', () => {
  const vector = behavior.find(({ id }) => id === 'port-summary-search')!;
  const data = vector.input!.data as { contact: { city: string } }[];
  const label: LabelElement = {
    type: 'Label',
    text: '**{city}**',
    options: { markup: 'markdown', interpolate: true, textParams: { city: '{item.contact.city}' } },
  };
  const firstCity = vector.expected!.filterTextForFirstRow;
  const withAccess = {
    core: { data },
    config: { jsonformsExtended: { dynamicValues: { enabled: true } } },
  } as JsonFormsSubStates;
  const output = (form: JsonFormsSubStates) =>
    data.map((row, index) =>
      labelSummaryText(form, label, String(index), row, undefined, evaluator),
    );
  expect(output(withAccess)[0]).toBe(firstCity);
  expect(output(withAccess).flatMap((text, index) => (text === firstCity ? [index] : []))).toEqual(
    vector.expected!.matchingRowIndices,
  );
  expect(output({ ...withAccess, config: {} })).toEqual(['****', '****']);
});

it('uses column keys for row-bound columns without requiring matching data properties', () => {
  const schema = { type: 'object', properties: { name: { type: 'string' } } };
  const authored = [{ field: 'rowSummary', scope: '#' }, { field: 'name' }, { field: 'missing' }];
  expect(tableColumns(schema, authored)).toEqual(authored.slice(0, 2));
  expect(tableColumns(schema, undefined)).toEqual([{ field: 'name' }]);
});

it('uses the first valid portable column and omits native options', () => {
  const schema = { type: 'object', properties: { name: {}, email: {} } };
  expect(tableColumns(schema, [])).toEqual([]);
  expect(tableColumns(schema, [{ field: 'unknown' }])).toEqual([]);
  expect(
    tableColumns(schema, [
      { field: 'email', width: -30, minWidth: 220, maxWidth: 180, valueGetter: 'data.email' },
      { field: 'name', width: 120 },
      { field: 'email', width: 40 },
      { field: 'summary', scope: '#', minWidth: Infinity, maxWidth: '20' },
    ]),
  ).toEqual([
    { field: 'email', minWidth: 220, maxWidth: 220 },
    { field: 'name', width: 120 },
    { field: 'summary', scope: '#' },
  ]);
});
