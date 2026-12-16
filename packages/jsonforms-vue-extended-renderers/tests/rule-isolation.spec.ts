// @vitest-environment jsdom
import {
  evalEnablement,
  evalReadonly,
  evalVisibility,
  RuleEffect,
  type UISchemaElement,
} from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref, shallowReactive } from 'vue';
import { expect, it, vi } from 'vitest';
import { createAjv } from '../src/core/validate';
import { useRuleResolver } from '../src/util/ruleValidation';
import { UIDiagnosticKey } from '@chobantonov/jsonforms-vue-renderer-common';
import { resolveUISchemaValidations } from '../src/util/uischema';

const trustedConfig = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };

function mountResolver() {
  const form = shallowReactive({ core: { ajv: createAjv() } });
  const report = vi.fn();
  let resolve!: ReturnType<typeof useRuleResolver>;
  const wrapper = mount(
    defineComponent(() => {
      resolve = useRuleResolver();
      return () => h('div');
    }),
    { global: { provide: { jsonforms: form, [UIDiagnosticKey]: report } } },
  );
  return { form, report, resolve, unmount: () => wrapper.unmount() };
}

it('isolates modifying rule schemas and preserves the authored layout', () => {
  const { form, resolve, unmount } = mountResolver();
  const schema = {
    type: 'object',
    properties: {
      value: { type: 'string', allOf: [{ transform: ['trim'] }, { const: 'test' }] },
      defaulted: { type: 'string', default: 'assigned' },
    },
  };
  const control: UISchemaElement = {
    type: 'Label',
    rule: { effect: RuleEffect.SHOW, condition: { scope: '#', schema } },
  };
  const plain = { type: 'Label' };
  const layout = { type: 'VerticalLayout', elements: [control, plain] };
  const data = { value: ' test ' };
  try {
    const resolved = resolve(layout) as typeof layout;
    expect(resolved.elements[1]).toBe(plain);
    expect(resolve(resolved)).toBe(resolved);
    expect(layout.elements[0]).toBe(control);
    expect(evalVisibility(resolved.elements[0]!, data, '', form.core.ajv, {})).toBe(true);
    expect(data).toEqual({ value: ' test ' });
    expect(form.core.ajv.validate(schema, data)).toBe(true);
    expect(data).toEqual({ value: 'test', defaulted: 'assigned' });
  } finally {
    unmount();
  }
});

it('reports an invalid rule reference once and uses an updated form validator', () => {
  const { form, report, resolve, unmount } = mountResolver();
  const reference = 'https://example.invalid/test-rule';
  try {
    const node = resolve({
      type: 'Label',
      rule: { effect: RuleEffect.SHOW, condition: { scope: '#', schema: { $ref: reference } } },
    });
    const visible = (data: unknown) => evalVisibility(node, data, '', form.core.ajv, {});
    expect(visible('text')).toBe(false);
    expect(visible('text')).toBe(false);
    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ code: 'rule.validationFailed' }),
    );
    const replacement = createAjv();
    replacement.addSchema({ type: 'string' }, reference);
    form.core = { ajv: replacement };
    expect(visible('text')).toBe(true);
    expect(visible(1)).toBe(false);
  } finally {
    unmount();
  }
});

it('recompiles rules when an existing host validator changes formats or keywords', () => {
  const { form, resolve, unmount } = mountResolver();
  const { ajv } = form.core;
  try {
    const label = (schema: object) =>
      resolve({
        type: 'Label',
        rule: { effect: RuleEffect.SHOW, condition: { scope: '#', schema } },
      });
    ajv.addFormat('live-format', /^old$/);
    const format = label({ type: 'string', format: 'live-format' });
    const visible = (node: UISchemaElement, value: string) =>
      evalVisibility(node, value, '', ajv, {});
    expect(visible(format, 'old')).toBe(true);
    ajv.addFormat('live-format', /^new$/);
    expect(visible(format, 'old')).toBe(false);
    expect(visible(format, 'new')).toBe(true);

    const addKeyword = (expected: string) =>
      ajv.addKeyword({
        keyword: 'hostMatch',
        validate: (_schema: boolean, data: unknown) => data === expected,
      });
    addKeyword('old');
    const keyword = label({ hostMatch: true });
    expect(visible(keyword, 'old')).toBe(true);
    ajv.removeKeyword('hostMatch');
    addKeyword('new');
    expect(visible(keyword, 'old')).toBe(false);
    expect(visible(keyword, 'new')).toBe(true);
  } finally {
    unmount();
  }
});

it('keeps serialized conditions intact and preserves scoped callback identity on a copy', () => {
  const { form, resolve, unmount } = mountResolver();
  const validate =
    '({ data, fullData }) => { data.value = "changed"; return data === fullData.rows[0]; }';
  const authored = {
    type: 'Label',
    rule: { effect: RuleEffect.SHOW, condition: { scope: '#', validate } },
  };
  try {
    const deserialized = resolveUISchemaValidations(authored, ref(trustedConfig));
    const data = { rows: [{ value: 'original' }] };
    expect(evalVisibility(resolve(deserialized!), data, 'rows.0', form.core.ajv, {})).toBe(true);
    expect(data.rows[0]?.value).toBe('original');
    expect(authored.rule.condition.validate).toBe(validate);
  } finally {
    unmount();
  }
});

it.each([
  [RuleEffect.ENABLE, evalEnablement, false],
  [RuleEffect.DISABLE, evalEnablement, false],
  [RuleEffect.SHOW, evalVisibility, false],
  [RuleEffect.HIDE, evalVisibility, false],
  [RuleEffect.READONLY, evalReadonly, true],
  [RuleEffect.WRITABLE, evalReadonly, true],
] as const)(
  'applies a conservative result for a disabled %s predicate',
  (effect, evaluate, fallback) => {
    const { form, report, resolve, unmount } = mountResolver();
    const node = {
      type: 'Control',
      rule: {
        effect,
        condition: {
          type: 'OR',
          conditions: [
            { scope: '#', schema: {} },
            { scope: '#', validate: 'invalid JavaScript' },
          ],
        },
      },
    };
    try {
      const prepared = resolve(node as unknown as UISchemaElement);
      expect(evaluate(prepared, {}, '', form.core.ajv, {})).toBe(fallback);
      expect(report).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ code: 'rule.evaluationDisabled' }),
      );
      // When allowed, the existing OR semantics still skip the second branch.
      const outcome =
        effect === RuleEffect.ENABLE ||
        effect === RuleEffect.SHOW ||
        effect === RuleEffect.READONLY;
      expect(evaluate(prepared, {}, '', form.core.ajv, trustedConfig)).toBe(outcome);
    } finally {
      unmount();
    }
  },
);

it.each([
  '() => 1',
  '() => { throw new Error("example"); }',
  'async () => { throw new Error("async example"); }',
  'invalid JavaScript',
])('rejects a failed or invalid running predicate %s', (validate) => {
  const { form, report, resolve, unmount } = mountResolver();
  try {
    const prepared = resolve({
      type: 'Button',
      rule: { effect: RuleEffect.DISABLE, condition: { scope: '#', validate } },
    } as unknown as UISchemaElement);
    expect(evalEnablement(prepared, {}, '', form.core.ajv, trustedConfig)).toBe(false);
    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ code: 'rule.evaluationFailed' }),
    );
  } finally {
    unmount();
  }
});

it('leaves a host function available without permission for serialized predicates', () => {
  const { form, report, resolve, unmount } = mountResolver();
  try {
    const node = resolve({
      type: 'Button',
      rule: {
        effect: RuleEffect.ENABLE,
        condition: { scope: '#', validate: ({ data }) => data === 'ready' },
      },
    });
    expect(evalEnablement(node, 'ready', '', form.core.ajv, {})).toBe(true);
    expect(report).not.toHaveBeenCalled();
  } finally {
    unmount();
  }
});
