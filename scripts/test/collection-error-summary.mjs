import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testCollectionErrorSummary(page, tag) {
  const data = { rows: Array.from({ length: 4 }, () => ({ quantity: 1 })) };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: { quantity: { type: 'integer', minimum: 4, i18n: 'quantity' } },
          },
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/rows', options: { table: true } },
    translations: {
      en: {
        'quantity.label': 'Translated quantity',
        'quantity.error.minimum': 'Enter {limit} or more.',
        'validation.showMore': 'Show {count} remaining',
      },
    },
    additionalErrors: [
      {
        instancePath: '/rows/3/quantity',
        schemaPath: '#/host',
        keyword: 'host',
        message: 'Review the quantity.',
        params: {},
      },
    ],
    data,
  });
  const show = form.getByRole('button', { name: 'Show error details', exact: true });
  const region = form.locator('[data-error-summary]');
  const entries = region.getByRole('listitem');
  try {
    await show.waitFor({ timeout: 3000 });
    await show.press('Enter');
    await region.waitFor();
    assert.equal(await region.getAttribute('aria-label'), '5 errors in items.');
    assert.deepEqual(await entries.allTextContents(), [
      '1 / Translated quantity: Enter 4 or more.',
      '2 / Translated quantity: Enter 4 or more.',
      '3 / Translated quantity: Enter 4 or more.',
    ]);
    await region.getByRole('button', { name: 'Show 2 remaining', exact: true }).press('Space');
    assert.deepEqual((await entries.allTextContents()).slice(3), [
      '4 / Translated quantity: Enter 4 or more.',
      '4 / Translated quantity: Review the quantity.',
    ]);
    await region.getByRole('button', { name: 'Show fewer errors', exact: true }).click();
    assert.equal(await entries.count(), 3);
    await form.evaluate((el) => {
      el.translations = { en: { ...el.translations.en, 'quantity.error.custom': '' } };
    });
    assert.equal(await region.getAttribute('aria-label'), '5 errors in items.');
    assert.deepEqual(await entries.allTextContents(), [
      '1 / Translated quantity',
      '2 / Translated quantity',
      '3 / Translated quantity',
    ]);
    await form.evaluate((el) => {
      el.validationMode = 'ValidateAndHide';
      el.translations = { en: { 'quantity.label': 'Translated quantity' } };
    });
    assert.equal(await region.getAttribute('aria-label'), '1 error in items.');
    assert.deepEqual(await entries.allTextContents(), [
      '4 / Translated quantity: Review the quantity.',
    ]);
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    await form.getByRole('button', { name: 'Hide error details', exact: true }).press('Enter');
    await region.waitFor({ state: 'hidden' });
  } finally {
    await form.evaluate((el) => el.remove());
  }
  await checkNestedItemDetail(page, tag);
}

async function checkNestedItemDetail(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              lines: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { price: { type: 'number', minimum: 1, i18n: 'schemaPrice' } },
                },
              },
            },
          },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/rows',
      options: {
        table: true,
        rowDetail: {
          presentation: 'dialog',
          detail: {
            type: 'VerticalLayout',
            elements: [
              {
                type: 'Control',
                scope: '#/properties/lines',
                i18n: 'orderLines',
                options: {
                  detail: {
                    type: 'Control',
                    scope: '#/properties/price',
                    i18n: 'linePrice',
                  },
                },
              },
            ],
          },
        },
      },
    },
    data: { rows: [{ lines: [] }, { lines: [{ price: 2 }, { price: 0 }] }] },
    translations: {
      en: {
        'orderLines.label': 'Order lines',
        'linePrice.label': 'Unit price',
        'linePrice.error.custom': 'Set a positive unit price.',
      },
    },
  });
  await form.getByRole('button', { name: 'Show error details', exact: true }).press('Enter');
  await form
    .locator('[data-error-summary]')
    .getByText('2 / Order lines / 2 / Unit price: Set a positive unit price.', { exact: true })
    .waitFor();
  await form.evaluate((el) => el.remove());
}
