// @vitest-environment jsdom
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import helpers from '@chobantonov/jsonforms-extended-spec/conformance/cel-helpers.json';
import { createAjv, type LabelElement } from '@jsonforms/core';
import { JsonForms } from '@jsonforms/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { h, markRaw, ref } from 'vue';
import MarkupText from '../src/components/MarkupText';
import { markupLabelRendererEntry } from '../src/renderers/MarkupLabelRenderer.entry';
import {
  evaluateWith,
  renderTemplate,
  resolveTextParams,
  splitTemplate,
  resolveLabelContent,
  escapeLabelMarkdown,
  LabelInterpolationContextKey,
  markdownPresentation,
  UIDiagnosticKey,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';

function vector<Input, Expected>(id: string) {
  const found = behavior.find((item) => item.id === id);
  if (!found) throw new Error(`Missing published behavior ${id}`);
  return found as unknown as { input: Input; expected: Expected };
}

type RenderInput = { uischema: LabelElement; config: Record<string, unknown> };
type SpanResult = { text: string; parameterSpans: string[] };
const spans = '[data-text-param]';
const names = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll(spans).map((span) => span.attributes('data-text-param'));

it('parses nested CEL maps and quoted braces alongside literal delimiters', () => {
  const source = `{{name}} { {"}":{"value":"nested"}}["}"].value } { '}' } {unfinished`;
  const result = renderTemplate(splitTemplate(source), {});
  expect(result.text).toBe('{name} nested } {unfinished');
  expect(result.failures).toEqual([]);
});

it('isolates reserved declarations and keeps bracket lookup of owned data keys', () => {
  const scope = JSON.parse('{"__proto__":"parameter","prototype":"other","member":"Morgan"}');
  const result = renderTemplate(splitTemplate('{member} / {__proto__} / {member}'), scope);
  expect(result.text).toBe('Morgan /  / Morgan');
  expect(result.failures).toEqual([expect.stringContaining('Reserved identifier: __proto__')]);
  expect(evaluateWith('data["__proto__"]', { data: scope }, 'en')).toBe('parameter');
});

it('evaluates a form value alongside its authored constructor property', () => {
  const { input, expected } = vector<
    { data: Record<string, string>; expression: string },
    { value: string }
  >('expression-own-constructor');
  expect(evaluateWith(input.expression, { data: input.data }, 'en')).toBe(expected.value);
  expect(evaluateWith('data["constructor"]', { data: input.data }, 'en')).toBe(
    input.data.constructor,
  );
});

it('honors the marker default, invalid local values and explicit disabling', async () => {
  const { input, expected } = vector<RenderInput, SpanResult>('styling-named-values');
  const { input: invalid } = vector<{ uncheckedLocalValues: unknown[] }, unknown>(
    'styling-invalid-local-default',
  );
  const wrapper = mount(JsonForms, {
    props: {
      ...input,
      schema: { type: 'object' },
      data: {},
      renderers: [markupLabelRendererEntry],
    },
  });
  await flushPromises();
  expect(wrapper.text()).toBe(expected.text);
  expect(names(wrapper)).toEqual(expected.parameterSpans);
  for (const textParamSpans of invalid.uncheckedLocalValues) {
    await wrapper.setProps({
      uischema: { ...input.uischema, options: { ...input.uischema.options, textParamSpans } },
    });
    expect(names(wrapper)).toEqual(expected.parameterSpans);
  }
  await wrapper.setProps({
    uischema: { ...input.uischema, options: { ...input.uischema.options, textParamSpans: false } },
  });
  expect(wrapper.text()).toBe(expected.text);
  expect(names(wrapper)).toEqual([]);
  wrapper.unmount();
});

it('leaves tracking off by default and keeps uninterpolated text literal', () => {
  const off = behavior.find(({ id }) => id === 'styling-switch-off')!;
  const disabled = vector<{ uischema: LabelElement; textParamSpans: boolean }, SpanResult>(
    'styling-interpolation-off',
  );
  const content = (label: LabelElement, config: RenderInput['config']) =>
    resolveLabelContent({
      text: label.text ?? '',
      options: label.options,
      form: {},
      config,
      evaluator: { renderTemplate, resolveTextParams },
      item: () => undefined,
      context: () => undefined,
      trackParameters: true,
    });
  for (const config of off.input.settings!) {
    const result = content(off.input.uischema as LabelElement, config);
    expect(result.substitutions !== undefined).toBe(off.expected.markerTracking);
    expect(result.failures).toEqual([]);
  }
  const literal = content(disabled.input.uischema, {
    jsonformsExtended: { markup: { textParamSpans: disabled.input.textParamSpans } },
  });
  expect(literal).toEqual({ text: disabled.expected.text, failures: [] });
});

it('marks nonempty bare parameters and preserves the unmarked text', () => {
  const { input, expected } = vector<
    { text: string; params: Record<string, unknown>; textParamSpans: boolean; locale: string },
    {
      parameterSpans: string[];
      spanTexts: string[];
      absentDataDiagnostic: boolean;
      unknownVariableDiagnostics: string[];
    }
  >('styling-eligibility');
  const segments = splitTemplate(input.text);
  const marked = renderTemplate(
    segments,
    input.params,
    undefined,
    input.locale,
    undefined,
    input.textParamSpans,
  );
  const plain = renderTemplate(segments, input.params, undefined, input.locale);
  const view = mount(MarkupText, {
    props: { text: marked.text, substitutions: marked.substitutions },
  });
  const baseline = mount(MarkupText, { props: { text: plain.text } });
  try {
    expect(names(view)).toEqual(expected.parameterSpans);
    expect(view.findAll(spans).map((span) => span.text())).toEqual(expected.spanTexts);
    for (const span of view.element.querySelectorAll(spans)) span.replaceWith(...span.childNodes);
    expect(view.element.innerHTML).toBe(baseline.element.innerHTML);
    expect(marked.failures.some((message) => /^(?:empty|optional):/.test(message))).toBe(
      expected.absentDataDiagnostic,
    );
    expect(
      marked.failures
        .filter((message) => message.includes('Unknown variable'))
        .map((message) => message.split(':')[0]),
    ).toEqual(expected.unknownVariableDiagnostics);
  } finally {
    view.unmount();
    baseline.unmount();
  }
});

it('keeps internal CEL bindings unavailable to authored expressions', () => {
  const params = { optional: null, string: 'client' };
  expect(evaluateWith('optional == null && string == "client"', params, 'en')).toBe(true);
  expect(evaluateWith('optional == null && string(42) == "42"', params, 'en')).toBe(true);
  expect(() =>
    evaluateWith('optional == null && __jsonforms_parameter_0 == null', params, 'en'),
  ).toThrow('Unknown variable: __jsonforms_parameter_0');
});

it('applies the published Label override to live host defaults without changing the text', async () => {
  const { input, expected } = vector<
    {
      text: string;
      params: Record<string, string>;
      cases: {
        config: RenderInput['config'];
        options: LabelElement['options'];
        expectedEffectiveValue: boolean;
      }[];
    },
    { parameterSpanNamesWhenEffectiveTrue: string[]; parameterSpansWhenEffectiveFalse: string[] }
  >('styling-label-override-precedence');
  const label = (options: LabelElement['options']): LabelElement => ({
    type: 'Label',
    text: input.text,
    options: { ...options, textParams: input.params },
  });
  const first = input.cases[0];
  const wrapper = mount(JsonForms, {
    props: {
      schema: { type: 'object' },
      data: {},
      uischema: label(first.options),
      config: first.config,
      renderers: markRaw([markupLabelRendererEntry]),
    },
  });
  try {
    await flushPromises();
    const original = wrapper.text();
    expect(original).toBe('Membership: Studio');
    for (const { config, options, expectedEffectiveValue } of input.cases) {
      await wrapper.setProps({ config, uischema: label(options) });
      expect(names(wrapper)).toEqual(
        expectedEffectiveValue
          ? expected.parameterSpanNamesWhenEffectiveTrue
          : expected.parameterSpansWhenEffectiveFalse,
      );
      expect(wrapper.text()).toBe(original);
    }
  } finally {
    wrapper.unmount();
  }
});

it('emits parameter markers in the order chosen by the active translation', async () => {
  const { input, expected } = vector<
    {
      params: Record<string, string>;
      messages: string[];
      interpolate: boolean;
      textParamSpans: boolean;
    },
    { parameterSpanOrders: string[][] }
  >('styling-translation-order');
  const label: LabelElement = {
    type: 'Label',
    i18n: 'membership',
    text: 'Fallback',
    options: {
      textParams: input.params,
      interpolate: input.interpolate,
      textParamSpans: input.textParamSpans,
    },
  };
  const wrapper = mount(JsonForms, {
    props: {
      schema: { type: 'object' },
      data: {},
      uischema: label,
      renderers: markRaw([markupLabelRendererEntry]),
    },
  });
  try {
    for (const [index, message] of input.messages.entries()) {
      await wrapper.setProps({
        i18n: { translate: (key, fallback) => (key === 'membership.text' ? message : fallback) },
      });
      await flushPromises();
      expect(names(wrapper)).toEqual(expected.parameterSpanOrders[index]);
      expect(wrapper.text()).toBe(
        expected.parameterSpanOrders[index].map((name) => input.params[name]).join(': '),
      );
    }
  } finally {
    wrapper.unmount();
  }
});

it('allows locale on the right-hand side and reports undeclared text variables', async () => {
  const { input, expected } = vector<
    RenderInput & { hostLocaleSequence: string[] },
    { textSequence: string[]; parameterSpans: string[] }
  >('interpolation-explicit-locale');
  const diagnostics: UIDiagnostic[] = [];
  const wrapper = mount(JsonForms, {
    props: {
      uischema: input.uischema,
      config: input.config,
      schema: { type: 'object' },
      data: {},
      renderers: [markupLabelRendererEntry],
    },
    global: {
      provide: { [UIDiagnosticKey]: (diagnostic: UIDiagnostic) => diagnostics.push(diagnostic) },
    },
  });
  for (const [index, locale] of input.hostLocaleSequence.entries()) {
    await wrapper.setProps({ i18n: { locale } });
    await flushPromises();
    expect(wrapper.text()).toBe(expected.textSequence[index]);
    expect(names(wrapper)).toEqual(expected.parameterSpans);
  }
  expect(diagnostics).toEqual([]);
  const undeclared = vector<RenderInput, SpanResult>('interpolation-undeclared-locale');
  await wrapper.setProps({ uischema: undeclared.input.uischema });
  expect(wrapper.element.textContent).toBe(undeclared.expected.text);
  expect(names(wrapper)).toEqual(undeclared.expected.parameterSpans);
  expect(diagnostics).toEqual([
    expect.objectContaining({
      code: 'label.interpolation',
      message: expect.stringContaining('locale'),
    }),
  ]);
  wrapper.unmount();
});

it('gates form and host data independently of translation, preserving absent and owned keys', async () => {
  const diagnostics: UIDiagnostic[] = [];
  const host = ref({
    greeting: 'Hello',
    run: () => {
      throw new Error('Host function called');
    },
  });
  const data = JSON.parse('{"constructor":"Department","name":"Morgan"}');
  const options = {
    template: true,
    interpolate: true,
    textParams: {
      greeting: '{context.greeting}',
      name: '{data.name}',
      department: '{data.constructor}',
      absent: '{data.missing.child}',
    },
  };
  const wrapper = mount(JsonForms, {
    props: {
      uischema: { type: 'Label', i18n: 'welcome', text: 'Fallback', options },
      config: { jsonformsExtended: { dynamicValues: { enabled: true } } },
      schema: { type: 'object' },
      data,
      renderers: [markupLabelRendererEntry],
      i18n: {
        translate: (key, fallback) =>
          key === 'welcome.text' ? '{greeting}, {name} ({department}){absent}' : fallback,
      },
    },
    global: {
      provide: {
        [LabelInterpolationContextKey]: host,
        [UIDiagnosticKey]: (diagnostic: UIDiagnostic) => diagnostics.push(diagnostic),
      },
    },
  });
  await flushPromises();
  expect(wrapper.text()).toBe('Hello, Morgan (Department)');
  expect(diagnostics).toEqual([]);
  host.value = { ...host.value, greeting: 'Welcome' };
  await flushPromises();
  expect(wrapper.text()).toBe('Welcome, Morgan (Department)');
  await wrapper.setProps({ config: {} });
  expect(wrapper.text()).toBe(',  ()');
  expect(diagnostics[0]?.message).toContain('Unknown variable');
  expect(() => evaluateWith('context.run()', { context: host.value }, 'en')).toThrow();
  wrapper.unmount();
});

it('resolves the nearest array item independently of root data and configuration', async () => {
  const schema = { type: 'object' };
  const data = { name: 'Root', rows: [{ name: 'Row', contacts: [{ name: 'Contact' }] }] };
  const config = { jsonformsExtended: { dynamicValues: { enabled: true } }, title: 'Config' };
  const wrapper = mount(markupLabelRendererEntry.renderer, {
    props: {
      schema,
      path: 'rows.0.contacts.0.name',
      uischema: {
        type: 'Label',
        text: '{root} / {row} / {title}',
        options: {
          interpolate: true,
          textParams: { root: '{data.name}', row: '{item.name}', title: '{config.title}' },
        },
      },
    },
    global: {
      provide: {
        jsonforms: { core: { data, schema, ajv: createAjv() }, config },
        dispatch: () => {},
      },
    },
  });
  await flushPromises();
  expect(wrapper.text()).toBe('Root / Contact / Config');
  await wrapper.setProps({ path: 'rows.0.name' });
  expect(wrapper.text()).toBe('Root / Row / Config');
  wrapper.unmount();
});

const markup = (
  source: string,
  params: Record<string, unknown>,
  profile: string,
  mark: boolean,
) => {
  const result = renderTemplate(
    splitTemplate(source),
    params,
    (text, index, segments) => escapeLabelMarkdown(text, index, segments, false),
    'en',
    undefined,
    mark,
  );
  const parsed = markdownPresentation(result.text, {
    profile,
    substitutions: result.substitutions,
  });
  const wrapper = mount({ render: () => h('div', parsed.nodes) });
  return wrapper;
};

it('preserves the Markdown tree and original text when parameter spans are removed', () => {
  const { input } = vector<
    { profiles: string[]; templates: string[]; params: Record<string, unknown> },
    unknown
  >('styling-markdown-equivalence');
  for (const profile of input.profiles) {
    for (const source of input.templates) {
      const plain = markup(source, input.params, profile, false);
      const marked = markup(source, input.params, profile, true);
      if (source === '**{member}**')
        expect(marked.get('strong [data-text-param="member"]').text()).toBe('(Morgan)');
      for (const span of marked.element.querySelectorAll(spans))
        span.replaceWith(...span.childNodes);
      expect(marked.element.innerHTML, `${profile} ${source}`).toBe(plain.element.innerHTML);
      expect(marked.find('a').exists()).toBe(false);
      plain.unmount();
      marked.unmount();
    }
  }
});

it('keeps the resolved link and its policy identical with marker tracking on or off', () => {
  const { input, expected } = vector<
    { text: string; params: Record<string, unknown>; urlValues: string[] },
    { safeHref: string }
  >('styling-markdown-urls');
  for (const mark of [false, true]) {
    for (const [index, url] of input.urlValues.entries()) {
      const wrapper = markup(input.text, { ...input.params, url }, 'extended', mark);
      if (index === 0) expect(wrapper.get('a').attributes('href')).toBe(expected.safeHref);
      else expect(wrapper.find('a').exists()).toBe(false);
      wrapper.unmount();
    }
  }
});

it('executes the published CEL URI-component vectors', () => {
  for (const test of helpers.cases) {
    const scope =
      'utf16CodeUnits' in test && test.utf16CodeUnits
        ? { value: String.fromCharCode(...test.utf16CodeUnits) }
        : (test.scope ?? {});
    if ('expected' in test)
      expect(evaluateWith(test.expression, scope, 'en'), test.id).toBe(test.expected);
    else expect(() => evaluateWith(test.expression, scope, 'en'), test.id).toThrow();
  }
});

it('formats the published date-time values as instants and diagnoses invalid timestamps', () => {
  const { input, expected } = vector<
    { expressions: string[]; values: string[]; locales: string[] },
    { unparseableValueContributesExpressionFailure: boolean }
  >('cel-date-time-formatting');
  const [expression] = input.expressions;
  const [offset, utc, malformed] = input.values;
  for (const locale of input.locales) {
    const formatted = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(utc));
    expect(evaluateWith(expression, { value: offset }, locale)).toBe(formatted);
    expect(evaluateWith(expression, { value: utc }, locale)).toBe(formatted);
    for (const value of [malformed, '2026-10-01T24:00:00Z', '2026-02-29T02:00:00+02:00']) {
      const result = renderTemplate(
        splitTemplate(`Before {${expression}} after`),
        { value },
        undefined,
        locale,
      );
      expect(result.text, value).toBe('Before  after');
      expect(result.failures.length === 1).toBe(
        expected.unparseableValueContributesExpressionFailure,
      );
    }
  }
});

const { input: formatterCases } = vector<
  {
    locales: string[];
    timestamp: string;
    numericCasesKey: 'numericCases';
    timestampCasesKey: 'timestampCases';
  },
  unknown
>('cel-numeric-and-timestamp-overloads');
it('matches Intl number formatting for the published CEL numeric overloads', () => {
  for (const locale of formatterCases.locales) {
    for (const test of helpers[formatterCases.numericCasesKey]) {
      const digits = 'precision' in test ? test.precision : undefined;
      const expected = new Intl.NumberFormat(locale, {
        style: test.format === 'number' ? 'decimal' : (test.format as 'currency' | 'percent'),
        currency: 'currency' in test ? test.currency : undefined,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(
        test.numericType === 'int' ? BigInt(test.referenceValue) : Number(test.referenceValue),
      );
      expect(evaluateWith(test.expression, test.scope, locale), test.id).toBe(expected);
    }
  }
});

it('matches Intl date formatting for the published CEL timestamp overloads', () => {
  for (const locale of formatterCases.locales) {
    for (const test of helpers[formatterCases.timestampCasesKey]) {
      const timestamp = new Date(formatterCases.timestamp);
      const expected = new Intl.DateTimeFormat(
        locale,
        test.style as Intl.DateTimeFormatOptions,
      ).format(timestamp);
      const expressions = [
        'value',
        '"2026-10-01T14:30:00+02:00"',
        `timestamp(${JSON.stringify(formatterCases.timestamp)})`,
      ];
      for (const expression of expressions) {
        expect(evaluateWith(`${test.function}(${expression})`, { value: timestamp }, locale)).toBe(
          expected,
        );
      }
      expect(() => evaluateWith(`${test.function}(1790857800)`, {}, locale)).toThrow();
      expect(() => evaluateWith(`${test.function}("not-a-date")`, {}, locale)).toThrow();
    }
  }
});
