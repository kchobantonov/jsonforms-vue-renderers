import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testDataProvider(page, tag) {
  const requests = [];
  let releaseSlowResponse;
  const slowResponse = new Promise((resolve) => {
    releaseSlowResponse = resolve;
  });
  const pattern = '**/provider-fixture/*';
  await page.route(pattern, async (route) => {
    const region = new URL(route.request().url()).pathname.split('/').at(-1);
    requests.push(region);
    if (region === 'slow') await slowResponse;
    if (region === 'failed') {
      await route.fulfill({ status: 503, json: [] });
      return;
    }
    const rows =
      region === 'literal'
        ? [
            { value: 'literal', label: 'Literal choice' },
            { id: 0, text: 'Zero choice' },
            { value: false, label: null, name: 'False choice' },
          ]
        : [{ code: region, title: region === 'fast' ? 'Latest choice' : 'Old choice' }];
    await route.fulfill({ json: rows }).catch((error) => {
      if (region !== 'slow') throw error;
    });
  });

  try {
    const form = await mountTemplateForm(page, tag, {
      data: { region: 'slow' },
      schema: {
        type: 'object',
        properties: {
          region: { type: 'string' },
          choice: { type: 'string', enum: ['slow', 'fast', 'literal', '0', 'false'] },
        },
      },
      uischema: {
        type: 'DataProvider',
        url: "{{data.region ? '/provider-fixture/' + data.region : ''}}",
        elements: [
          {
            type: 'Control',
            scope: '#/properties/choice',
            label: 'Remote choice',
            options: {
              variant: 'data-provider-select',
              'item-value': '{{code}}',
              'item-text': '{{title}}',
              antdv: { Select: { disabled: false } },
              shadcn: { SelectRoot: { disabled: false } },
              vuetify: { 'v-select': { disabled: false } },
            },
          },
        ],
      },
    });
    const input = form.getByRole('combobox').last();
    const openChoices = () => {
      if (tag.endsWith('vuetify')) return form.locator('.v-select .v-field').click();
      if (tag.endsWith('antdv')) return input.press('ArrowDown');
      return input.click();
    };
    await input.waitFor();
    const blocked = form.getByText('To use trusted data provider templates', { exact: false });
    await blocked.first().waitFor({ timeout: 3000 });
    assert.deepEqual(requests, []);

    const slowRequest = page.waitForRequest('**/provider-fixture/slow');
    await form.evaluate((el) => {
      el.config = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };
    });
    await slowRequest;
    assert.equal(await input.isDisabled(), true);

    const fastRequest = page.waitForResponse('**/provider-fixture/fast');
    await form.evaluate((el) => {
      el.data = { region: 'fast' };
    });
    assert.ok((await fastRequest).ok());
    releaseSlowResponse();
    await openChoices();
    const options = tag.endsWith('antdv')
      ? form.locator('.ant-select-item-option')
      : form.getByRole('option');
    const latest = options.filter({ hasText: 'Latest choice' });
    await latest.waitFor();
    assert.equal(await options.filter({ hasText: 'Old choice' }).count(), 0);
    await latest.click();
    await page.waitForFunction(
      (name) => [...document.querySelectorAll(name)].at(-1)?.latestData?.choice === 'fast',
      tag,
    );
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    await form.evaluate((el) => {
      el.config = { ...el.config, separateReadonlyFromDisabled: true };
      el.readonly = true;
    });
    if (tag.endsWith('vuetify')) {
      await input.waitFor();
      assert.equal(await input.isEnabled(), true);
      await form
        .locator('.v-select__selection-text')
        .getByText('Latest choice', { exact: true })
        .waitFor();
      await form.getByRole('listbox').waitFor({ state: 'hidden' });
      await input.press('Space');
      assert.equal(await input.getAttribute('aria-expanded'), 'false');
    } else {
      const readonly = form.getByRole('textbox', { name: 'Remote choice', exact: true });
      await readonly.waitFor();
      assert.equal(await readonly.isEditable(), false);
      assert.equal(await readonly.inputValue(), 'Latest choice');
      await readonly.focus();
      await readonly.and(page.locator(':focus')).waitFor();
    }
    assert.equal(await form.evaluate((el) => el.latestData.choice), 'fast');

    await form.evaluate((el) => {
      el.readonly = false;
      el.config = { ...el.config, separateReadonlyFromDisabled: false };
    });
    await input.waitFor();
    const clear = tag.endsWith('antdv')
      ? form.locator('.ant-select-clear')
      : tag.endsWith('vuetify')
        ? form.locator('.v-field__clearable .v-icon')
        : form.getByRole('button', { name: 'Clear value' });
    await clear.click();
    await page.waitForFunction((name) => {
      const data = [...document.querySelectorAll(name)].at(-1)?.latestData;
      return data && data.choice === undefined;
    }, tag);

    await form.evaluate((el) => {
      el.readonly = true;
    });
    assert.equal(await input.isDisabled(), true);
    assert.deepEqual(requests, ['slow', 'fast']);
    await form.evaluate((el, legacy) => {
      el.readonly = false;
      if (legacy) {
        el.uischema = {
          ...el.uischema,
          url: "{{data.value.region ? '/provider-fixture/' + data.value.region : ''}}",
        };
      }
      el.data = { region: 'failed', choice: 'fast' };
    }, tag.endsWith('vuetify'));
    await form.getByText('Request failed with status 503', { exact: false }).first().waitFor();
    assert.equal(await form.evaluate((el) => el.latestData.choice), 'fast');
    await form.evaluate((el) => {
      el.data = { region: '', choice: 'fast' };
    });
    await form
      .getByText('Request failed with status 503', { exact: false })
      .first()
      .waitFor({ state: 'hidden' });
    assert.deepEqual(requests, ['slow', 'fast', 'failed']);
    await form.evaluate((el) => {
      el.config = {};
      el.data = { region: 'blocked', choice: 'fast' };
    });
    await blocked.first().waitFor();
    assert.equal(await form.evaluate((el) => el.latestData.choice), 'fast');
    assert.deepEqual(requests, ['slow', 'fast', 'failed']);

    const literalRequest = page.waitForResponse('**/provider-fixture/literal');
    await form.evaluate((el) => {
      el.uischema = { ...el.uischema, url: '/provider-fixture/literal' };
    });
    assert.ok((await literalRequest).ok());
    await blocked.first().waitFor();
    assert.equal(await form.evaluate((el) => el.latestData.choice), 'fast');
    await form.evaluate((el) => {
      const [control] = el.uischema.elements;
      el.config = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };
      el.uischema = {
        ...el.uischema,
        elements: [
          { ...control, options: { ...control.options, 'item-text': '{{missing.title}}' } },
        ],
      };
    });
    const failed = form.getByText('The data provider options could not render.', { exact: true });
    await failed.first().waitFor();
    await form.evaluate((el) => {
      el.config = {};
      const [control] = el.uischema.elements;
      el.uischema = {
        ...el.uischema,
        elements: [{ ...control, options: { variant: 'data-provider-select' } }],
      };
    });
    await failed.first().waitFor({ state: 'hidden' });
    for (const [label, value] of [
      ['Zero choice', '0'],
      ['False choice', 'false'],
      ['Literal choice', 'literal'],
    ]) {
      await openChoices();
      const option = options.filter({ hasText: label });
      await option.click();
      await page.waitForFunction(
        ([tag, value]) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.choice === value,
        [tag, value],
      );
      await option.waitFor({ state: 'hidden' });
    }
    assert.deepEqual(requests, ['slow', 'fast', 'failed', 'literal']);
    await form.evaluate((el) => el.remove());
  } finally {
    releaseSlowResponse();
    await page.unroute(pattern);
  }
}
