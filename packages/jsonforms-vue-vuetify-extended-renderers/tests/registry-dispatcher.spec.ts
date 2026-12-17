import { sliderContractTests } from '../../jsonforms-vue-extended-renderers/tests/support/sliderContract';
import { oneOfDropdownRendererEntry } from '../src/overrides/OneOfDropdownRenderer.entry';
import { choiceCardsRendererEntry } from '../src/overrides/ChoiceCardsRenderer.entry';
import { scalarCompositionRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { vuetifyAllOfRendererEntry } from '../src/overrides';
import type { ControlElement, JsonSchema7, Layout, UISchemaElement } from '@jsonforms/core';
import { JsonForms } from '@jsonforms/vue';
import {
  dateControlRendererEntry,
  dateTimeControlRendererEntry,
  extendedVuetifyRenderers,
  LabelRenderer,
  mixedRendererEntry,
  stringMaskControlRendererEntry,
  timeControlRendererEntry,
  VerticalLayoutRenderer as UpstreamVerticalLayout,
} from '@jsonforms/vue-vuetify';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

import { defineComponent, h, markRaw, type Component } from 'vue';
import { describe, expect, it } from 'vitest';
import ArrayLayout from '../src/overrides/ArrayLayoutValidationRenderer.vue';
import ArrayTable from '../src/overrides/ArrayTableRenderer.vue';
import AnyOf from '../src/overrides/AnyOfRenderer.vue';
import CategorizationAccordion from '../src/overrides/CategorizationAccordionRenderer.vue';
import Categorization from '../src/overrides/CategorizationRenderer.vue';
import CategorizationStepper from '../src/overrides/CategorizationStepperRenderer.vue';
import CheckboxChoices from '../src/overrides/CheckboxChoiceRenderer.vue';
import Chips from '../src/overrides/ChipsControlRenderer.vue';
import {
  EnumChoiceRenderer,
  OneOfRadioChoiceRenderer,
} from '../src/overrides/EnumControlRenderers';
import SliderControlRenderer from '../src/overrides/SliderControlRenderer.vue';
import Mixed from '../src/overrides/MixedRenderer.vue';
import MultiEnumSelect from '../src/overrides/MultiEnumSelectRenderer.vue';
import Numeric from '../src/overrides/NumericControlRenderer.vue';
import ObjectRenderer from '../src/overrides/ObjectRenderer';
import OneOfTabs from '../src/overrides/OneOfTabRenderer.vue';
import Text from '../src/overrides/TextControlRenderer.vue';
import TableCompositeCell from '../src/overrides/TableCompositeCellRenderer.vue';
import VerticalLayout from '../src/overrides/VerticalLayoutRenderer.vue';
import {
  AgGridArrayControlRenderer as AgGrid,
  ColorRenderer as Color,
  DurationRenderer as Duration,
  FileRenderer as File,
  GroupRenderer as Group,
  MonacoRenderer as Monaco,
  VuetifyHorizontalColumnsRenderer as HorizontalLayout,
  vuetifyRenderersWithExtensions,
} from '../src/renderers';
import Cron from '../src/renderers/CronRenderer.vue';
import DataProviderSelect from '../src/renderers/DataProviderSelectRenderer.vue';

// Keep the shipping testers and ordering. Give each component a stand-in so this
// test can identify the winner without starting Monaco, AG Grid, or native overlays.
const components = [...new Set(vuetifyRenderersWithExtensions.map(({ renderer }) => renderer))];
const renderers = markRaw(
  vuetifyRenderersWithExtensions.map(({ tester, renderer }) => ({
    tester,
    renderer: defineComponent({
      inheritAttrs: false,
      setup: () => () => h('output', { 'data-renderer': components.indexOf(renderer) }),
    }),
  })),
);

const control = (options?: ControlElement['options']): ControlElement => ({
  type: 'Control',
  scope: '#',
  options,
});
const text: JsonSchema7 = { type: 'string' };
const color: JsonSchema7 = { type: 'string', format: 'color' };
const enumString: JsonSchema7 = { type: 'string', enum: ['a', 'b'] };
const branch: JsonSchema7 = {
  oneOf: [
    { type: 'object', title: 'Account', properties: { account: text }, required: ['account'] },
    { type: 'object', title: 'Team', properties: { team: text }, required: ['team'] },
  ],
};
const choices: JsonSchema7 = { type: 'array', uniqueItems: true, items: enumString };
const nestedRows: JsonSchema7 = {
  type: 'array',
  items: { type: 'object', properties: { name: text, detail: branch } },
};
const unrestricted: JsonSchema7 = { type: 'array', items: {} };
const layout = (
  type: string,
  elements: UISchemaElement[] = [],
  options?: Layout['options'],
): Layout => ({ type, elements, options });
const categorization = (variant?: string) =>
  layout('Categorization', [layout('Category')], { variant });

type RoutingCase = [string, JsonSchema7, UISchemaElement, Component];
const cases: RoutingCase[] = [
  [
    'AG Grid resolves a root reference to an array',
    { $ref: '#/definitions/rows', definitions: { rows: nestedRows } },
    control({ variant: 'ag-grid' }),
    AgGrid,
  ],
  ['plain label uses upstream', {}, { type: 'Label', text: 'Heading' }, LabelRenderer],
  [
    'custom layout types retain the upstream fallback',
    {},
    layout('CustomLayout'),
    UpstreamVerticalLayout,
  ],
  ['vertical layout uses the local children', {}, layout('VerticalLayout'), VerticalLayout],
  ['horizontal layout uses the local columns', {}, layout('HorizontalLayout'), HorizontalLayout],
  ['group uses the local container', {}, layout('Group'), Group],
  ['default categories use the local tabs', {}, categorization(), Categorization],
  ['authored stepper wins on categorization', {}, categorization('stepper'), CategorizationStepper],
  [
    'authored accordion wins on categorization',
    {},
    categorization('accordion'),
    CategorizationAccordion,
  ],
  [
    'numeric slider uses the local schema-aligned slider',
    { type: 'number', minimum: 0, maximum: 10, default: 5 },
    control({ slider: true }),
    SliderControlRenderer,
  ],
  [
    'ineligible slider falls back to the local numeric field',
    { type: 'number', minimum: 0, maximum: 10 },
    control({ slider: true }),
    Numeric,
  ],
  [
    'ordinary object conjunction uses shared AllOf',
    { allOf: [{ type: 'object', properties: { name: text } }] },
    control(),
    vuetifyAllOfRendererEntry.renderer,
  ],
  ['ordinary text uses the local field', text, control(), Text],
  ['color stays ahead of ordinary text', color, control(), Color],
  ['duration stays ahead of ordinary text', text, control({ format: 'duration' }), Duration],
  [
    'duration stays ahead of a generic mask',
    { type: 'string', format: 'duration' },
    control({ mask: '##-##' }),
    Duration,
  ],
  ['color stays ahead of a generic mask', text, control({ format: 'color', mask: '##-##' }), Color],
  ['cron stays ahead of ordinary text', text, control({ format: 'cron' }), Cron],
  ['code stays ahead of ordinary text', text, control({ format: 'code' }), Monaco],
  [
    'file format stays ahead of the array table',
    { type: 'array', items: text },
    control({ format: 'file', columnDefs: [{ field: '' }] }),
    File,
  ],
  [
    'object-valued table cells use a compact summary without authored details',
    { type: 'object', properties: { name: text } },
    control({ table: true, tableCell: true }),
    TableCompositeCell,
  ],
  [
    'array-valued table cells use a compact summary without authored details',
    { type: 'array', items: { type: 'object', properties: { name: text } } },
    control({ table: true, tableCell: true }),
    TableCompositeCell,
  ],
  [
    'a table with a hidden label keeps the table renderer',
    { type: 'array', items: { type: 'object', properties: { name: text } } },
    { ...control({ table: true }), label: false },
    ArrayTable,
  ],
  [
    'array-level detail options do not turn a table into a composite cell',
    nestedRows,
    control({ table: true, detail: 'DEFAULT' }),
    ArrayTable,
  ],
  [
    'file cells keep the file renderer',
    { type: 'array', items: text },
    control({ format: 'file', table: true, tableCell: true }),
    File,
  ],
  ['plain enum uses the local choice control', enumString, control(), EnumChoiceRenderer],
  [
    'explicit provider stays ahead of a string enum',
    enumString,
    control({ variant: 'data-provider-select' }),
    DataProviderSelect,
  ],
  [
    'the finite oneOf radio stays ahead of branch tabs',
    { oneOf: [{ const: 1 }, { const: 2 }] },
    control({ format: 'radio' }),
    OneOfRadioChoiceRenderer,
  ],
  [
    'structural oneOf uses the shared dropdown',
    branch,
    control(),
    oneOfDropdownRendererEntry.renderer,
  ],
  ['authored tabs still win against the dropdown', branch, control({ variant: 'tab' }), OneOfTabs],
  [
    'authored choice cards stay ahead of branches',
    branch,
    control({ format: 'cards' }),
    choiceCardsRendererEntry.renderer,
  ],
  [
    'free text with enum suggestions uses the text field',
    { anyOf: [text, enumString] },
    control(),
    Text,
  ],
  ['structural anyOf uses the local tabs', { anyOf: branch.oneOf }, control(), AnyOf],
  [
    'validation-only composition delegates to a scalar',
    { type: 'string', allOf: [{ minLength: 2 }] },
    control(),
    scalarCompositionRendererEntry.renderer,
  ],
  [
    'ordinary objects use the local object control',
    { type: 'object', properties: { name: text } },
    control(),
    ObjectRenderer,
  ],
  ['nullable values use the local mixed control', { type: ['string', 'null'] }, control(), Mixed],
  [
    'mixed code profile stays ahead of mixed tree',
    { type: ['string', 'null'] },
    control({ structuredLayout: 'code' }),
    Monaco,
  ],
  [
    'multi-select stays ahead of the ordinary array table',
    choices,
    control({ variant: 'multi-select' }),
    MultiEnumSelect,
  ],
  ['chips stay ahead of the ordinary array table', choices, control({ variant: 'chips' }), Chips],
  [
    'normal primitive arrays use the local table',
    { type: 'array', items: text },
    control(),
    ArrayTable,
  ],
  ['unrestricted array items use the local array layout', unrestricted, control(), ArrayLayout],
  ['finite-choice arrays default to checkboxes', choices, control(), CheckboxChoices],
  [
    'finite-choice arrays can explicitly select a plain table',
    choices,
    control({ format: 'table' }),
    ArrayTable,
  ],
  [
    'authored AG Grid wins on nested arrays',
    nestedRows,
    control({ variant: 'ag-grid', columnDefs: [{ field: 'name' }] }),
    AgGrid,
  ],
  [
    'authored AG Grid wins on finite-choice arrays',
    choices,
    control({ variant: 'ag-grid' }),
    AgGrid,
  ],
  [
    'authored AG Grid wins on unrestricted arrays',
    unrestricted,
    control({ variant: 'ag-grid' }),
    AgGrid,
  ],
];

describe('Vuetify extension registry', () => {
  it('preserves upstream ordering after replacing mixed, masked, and temporal controls', () => {
    const inherited = vuetifyRenderersWithExtensions.filter((entry) =>
      extendedVuetifyRenderers.includes(entry),
    );
    const replaced = [
      mixedRendererEntry,
      stringMaskControlRendererEntry,
      dateControlRendererEntry,
      dateTimeControlRendererEntry,
      timeControlRendererEntry,
    ];
    expect(inherited).toEqual(
      extendedVuetifyRenderers.filter((entry) => !replaced.includes(entry)),
    );
  });

  it.each(cases)('%s', (_name, schema, uischema, expected) => {
    const index = components.indexOf(expected);
    expect(index).toBeGreaterThanOrEqual(0);
    const form = mount(JsonForms, { props: { schema, uischema, renderers } });
    try {
      const selected = Number(form.get('output').attributes('data-renderer'));
      expect(selected, `selected ${components[selected]?.name}`).toBe(index);
    } finally {
      form.unmount();
    }
  });
});

sliderContractTests(vuetifyRenderersWithExtensions, [createVuetify()], 'unsupported', false);
