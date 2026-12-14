import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testComputedDefaults(page, tag) {
  await page.evaluate(() => {
    window.defaultProviderCalls = 0;
  });
  const config = { jsonformsExtended: { security: { allowScriptEvaluation: false } } };
  const form = await mountTemplateForm(page, tag, {
    config,
    data: { revision: 'original' },
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        revision: { type: 'string' },
        upgradeMonth: { type: 'integer' },
      },
      dynamicDefaults: {
        title: {
          func: 'dynamic',
          args: {
            func: '({ text }) => { window.defaultProviderCalls += 1; return text; }',
            text: 'Authorized default',
          },
        },
        upgradeMonth: { func: 'dateUnit', args: { date: '2025-02-15', unit: 'month' } },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/title' },
        {
          type: 'Label',
          text: 'The rule default matched',
          rule: {
            effect: 'SHOW',
            condition: {
              scope: '#',
              schema: {
                allOf: [
                  {
                    type: 'object',
                    dynamicDefaults: {
                      ruleOnly: { func: 'dynamic', args: { func: '() => true' } },
                    },
                  },
                  { type: 'object', required: ['ruleOnly'] },
                ],
              },
            },
          },
        },
      ],
    },
  });
  const field = form.getByRole('textbox', { name: 'Title' });
  const conditional = form.getByText('The rule default matched', { exact: true });
  await field.waitFor();
  assert.equal(await field.inputValue(), '');
  assert.equal(await conditional.count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    revision: 'original',
    upgradeMonth: 1,
  });
  assert.equal(await page.evaluate(() => window.defaultProviderCalls), 0);
  assert.ok((await form.evaluate((el) => el.diagnostics)).includes('validator.scriptDisabled'));

  await form.evaluate((el) => {
    el.config = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };
    el.data = { revision: 'permitted' };
  });
  await conditional.waitFor();
  assert.equal(await field.inputValue(), 'Authorized default');
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    revision: 'permitted',
    title: 'Authorized default',
    upgradeMonth: 1,
  });
  const allowedCalls = await page.evaluate(() => window.defaultProviderCalls);
  assert.ok(allowedCalls > 0);

  await form.evaluate((el, denied) => {
    el.config = denied;
    el.data = { revision: 'revoked' };
  }, config);
  await conditional.waitFor({ state: 'hidden' });
  assert.equal(await field.inputValue(), '');
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    revision: 'revoked',
    upgradeMonth: 1,
  });
  assert.equal(await page.evaluate(() => window.defaultProviderCalls), allowedCalls);
  await form.evaluate((el) => el.remove());
}
