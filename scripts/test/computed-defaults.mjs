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
  await testGeneratedDefaults(page, tag);
}

async function testGeneratedDefaults(page, tag) {
  const url = page.url();
  await replaceLocation(page, '?defaultSource=query#/form?defaultSource=ignored');
  const form = await mountTemplateForm(page, tag, {
    data: {},
    schema: {
      type: 'object',
      properties: {
        source: { type: 'string', title: 'Source', minLength: 3 },
        opensOn: { type: 'string', title: 'Opens on' },
        confirmed: { type: 'boolean', title: 'Confirmed', default: false },
      },
      required: ['source'],
      dynamicDefaults: {
        source: { func: 'searchParams', args: { param: 'defaultSource' } },
        opensOn: {
          func: 'date',
          args: { date: '2025-02-15', duration: 'P1D', op: 'subtract', format: 'YYYY/MM/DD' },
        },
      },
    },
  });
  try {
    const source = form.getByRole('textbox', { name: 'Source', exact: true });
    await source.waitFor();
    assert.equal(await source.inputValue(), 'query');
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
    assert.equal(
      await form.getByRole('textbox', { name: 'Opens on', exact: true }).inputValue(),
      '2025/02/14',
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      confirmed: false,
      source: 'query',
      opensOn: '2025/02/14',
    });

    await replaceLocation(page, '#/form?defaultSource=current');
    await form.getByRole('checkbox', { name: 'Confirmed', exact: true }).check();
    assert.equal(await source.inputValue(), 'query');
    assert.equal(await form.evaluate((el) => el.latestData.confirmed), true);
    await source.fill('Edited');
    await source.press('Tab');
    await sourceValue(form, 'Edited');
    await form.evaluate((el) => (el.data = {}));
    await sourceValue(form, 'current');
    assert.equal(await source.inputValue(), 'current');
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    await replaceLocation(page, '?defaultSource=x');
    await source.fill('');
    await source.press('Tab');
    await sourceValue(form, 'x');
    assert.equal(await source.inputValue(), 'x');
    assert.deepEqual(
      await form.evaluate((el) =>
        el.latestErrors.map(({ instancePath, keyword }) => [instancePath, keyword]),
      ),
      [['/source', 'minLength']],
    );
  } finally {
    await form.evaluate((el) => el.remove());
    await replaceLocation(page, url);
  }
}

function replaceLocation(page, suffix) {
  return page.evaluate((value) => {
    // Keep the running application and validator while changing the current URL.
    const url = new URL(value, `${location.origin}${location.pathname}`);
    history.replaceState(history.state, '', url);
  }, suffix);
}

async function sourceValue(form, value) {
  const host = await form.elementHandle();
  try {
    await form
      .page()
      .waitForFunction(([el, source]) => el.latestData?.source === source, [host, value]);
  } finally {
    await host.dispose();
  }
}
