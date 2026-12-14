import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const rootCondition = {
  scope: '#',
  schema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        allOf: [{ transform: ['trim', 'toUpperCase'] }, { const: 'ORIGINAL' }],
      },
      ruleDefault: { type: 'string', default: 'only in the predicate' },
    },
  },
};
const label = (text, condition) => ({ type: 'Label', text, rule: { effect: 'SHOW', condition } });
const removeForm = (form) => form.evaluate((el) => el.remove());
const trusted = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };

async function checkRootRules(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    config: trusted,
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        normalDefault: { type: 'string', default: 'assigned by validation' },
      },
      required: ['name'],
    },
    data: { name: '  original  ' },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/name' },
        label('Nested predicates matched', {
          type: 'AND',
          conditions: [
            rootCondition,
            {
              type: 'OR',
              conditions: [
                { scope: '#/properties/missing', schema: {}, failWhenUndefined: true },
                { scope: '#', schema: { $ref: '/#' } },
              ],
            },
          ],
        }),
        label('Missing value matched', {
          scope: '#/properties/missing',
          schema: {},
          failWhenUndefined: true,
        }),
        label('Function predicate matched', {
          scope: '#',
          validate:
            '({ data, fullData }) => { data.functionDefault = "only in the callback"; return data === fullData; }',
        }),
        {
          type: 'Button',
          label: 'Submit validated data',
          action: 'submit',
          rule: { effect: 'ENABLE', condition: { scope: '#', schema: { $ref: '/#' } } },
        },
      ],
    },
  });
  await form.getByText('Nested predicates matched').waitFor();
  await form.getByText('Function predicate matched').waitFor();
  assert.equal(await form.getByText('Missing value matched').count(), 0);
  const submit = form.getByRole('button', { name: 'Submit validated data' });
  await submit.waitFor();
  assert.equal(await submit.isEnabled(), true);
  assert.deepEqual(await form.evaluate((el) => ({ model: el.data, event: el.latestData })), {
    model: { name: '  original  ', normalDefault: 'assigned by validation' },
    event: { name: '  original  ', normalDefault: 'assigned by validation' },
  });
  await form.evaluate((el) => (el.data = { name: 17 }));
  await form.getByText('Nested predicates matched').waitFor({ state: 'hidden' });
  assert.equal(await submit.isDisabled(), true);
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    name: 17,
    normalDefault: 'assigned by validation',
  });
  await form.evaluate((el) => {
    el.schema = { type: 'object', properties: { name: { const: 17 } }, required: ['name'] };
  });
  await form.locator('button:enabled').filter({ hasText: 'Submit validated data' }).waitFor();
  assert.equal(await submit.isEnabled(), true);
  await removeForm(form);
}

async function checkDetailRule(page, tag, useRegistry) {
  const detail = {
    type: 'VerticalLayout',
    elements: [
      label('The scoped item matched', rootCondition),
      label('The scoped script matched', {
        scope: '#',
        validate: '({ data, fullData, path }) => data === fullData.record && path === "record"',
      }),
    ],
  };
  const record = { name: '  original  ' };
  const form = await mountTemplateForm(page, tag, {
    config: trusted,
    schema: {
      type: 'object',
      properties: { record: { type: 'object', properties: { name: { type: 'string' } } } },
    },
    data: { record },
    uischema: {
      type: 'Control',
      scope: '#/properties/record',
      options: useRegistry ? {} : { detail },
    },
    uischemas: useRegistry ? [{ tester: '() => 5', uischema: detail }] : [],
  });
  await form.getByText('The scoped item matched').waitFor();
  await form.getByText('The scoped script matched').waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData), { record });
  await removeForm(form);
}

async function checkPermissions(page, tag) {
  await page.evaluate(() => {
    window.ruleProbeCalls = 0;
  });
  const action = (label, effect, condition) => ({
    type: 'Button',
    label,
    action: 'submit',
    rule: { effect, condition },
  });
  const form = await mountTemplateForm(page, tag, {
    data: { name: 'ready' },
    schema: { type: 'object', properties: { name: { type: 'string' } } },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        action('Allowed when prepared', 'ENABLE', {
          type: 'AND',
          conditions: [
            { scope: '#/properties/name', schema: { const: 'ready' } },
            {
              scope: '#/properties/name',
              validate: '({ data }) => { window.ruleProbeCalls += 1; return data === "ready"; }',
            },
          ],
        }),
        action('Disabled when matched', 'DISABLE', { scope: '#', validate: '() => false' }),
        action('Invalid callback', 'DISABLE', { scope: '#', validate: 'async () => true' }),
      ],
    },
  });
  const names = ['Allowed when prepared', 'Disabled when matched', 'Invalid callback'];
  const buttons = names.map((name) => form.getByRole('button', { name, exact: true }));
  for (const button of buttons) await button.waitFor();
  for (const button of buttons) assert.equal(await button.isDisabled(), true);
  assert.equal(await page.evaluate(() => window.ruleProbeCalls), 0);
  assert.ok((await form.evaluate((el) => el.diagnostics)).includes('rule.evaluationDisabled'));

  await form.evaluate((el, config) => (el.config = config), trusted);
  await page.waitForFunction(() => window.ruleProbeCalls > 0);
  assert.equal(await buttons[0].isEnabled(), true);
  assert.equal(await buttons[1].isEnabled(), true);
  assert.equal(await buttons[2].isDisabled(), true);
  assert.ok((await form.evaluate((el) => el.diagnostics)).includes('rule.evaluationFailed'));

  const calls = await page.evaluate(() => window.ruleProbeCalls);
  await form.evaluate(
    (el) => (el.config = { jsonformsExtended: { security: { allowScriptEvaluation: false } } }),
  );
  for (const button of buttons) assert.equal(await button.isDisabled(), true);
  assert.equal(await page.evaluate(() => window.ruleProbeCalls), calls);
  await removeForm(form);
}

export async function testRuleIsolation(page, tag) {
  await checkRootRules(page, tag);
  await checkDetailRule(page, tag, false);
  await checkDetailRule(page, tag, true);
  await checkPermissions(page, tag);
}
