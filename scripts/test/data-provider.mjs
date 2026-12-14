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
    const rows = [{ code: region, title: region === 'fast' ? 'Latest choice' : 'Old choice' }];
    await route.fulfill({ json: rows }).catch((error) => {
      if (region !== 'slow') throw error;
    });
  });

  try {
    const slowRequest = page.waitForRequest('**/provider-fixture/slow').catch((error) => error);
    const form = await mountTemplateForm(page, tag, {
      data: { region: 'slow' },
      schema: {
        type: 'object',
        properties: {
          region: { type: 'string' },
          choice: { type: 'string', enum: ['slow', 'fast'] },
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
            },
          },
        ],
      },
    });
    const input = form.getByRole('combobox').last();
    await input.waitFor();
    const initialRequest = await slowRequest;
    if (initialRequest instanceof Error) throw initialRequest;
    assert.equal(await input.isDisabled(), true);

    const fastRequest = page.waitForResponse('**/provider-fixture/fast');
    await form.evaluate((el) => {
      el.data = { region: 'fast' };
    });
    assert.ok((await fastRequest).ok());
    releaseSlowResponse();
    if (tag.endsWith('vuetify')) await form.locator('.v-select .v-field').click();
    else await input.click();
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
    await form.evaluate((el) => el.remove());
  } finally {
    releaseSlowResponse();
    await page.unroute(pattern);
  }
}
