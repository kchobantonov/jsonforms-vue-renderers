import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';
import { assertRejectedPropertyTooltip } from './additional-properties.mjs';

export async function testUnevaluatedFeedback(page, tag) {
  const objectScope = '#/properties/profile';
  const layout = (allowAdditionalPropertiesIfMissing) => ({
    type: 'VerticalLayout',
    elements: [
      {
        type: 'Control',
        scope: objectScope,
        label: false,
        i18n: 'profile',
        options: { allowAdditionalPropertiesIfMissing },
      },
      { type: 'Control', scope: '#/properties/rows', i18n: 'rows' },
    ],
  });
  const forbidden = 'raw.key/~';
  const data = {
    profile: {
      enabled: true,
      permitted: 'Evaluated by the active branch',
      [forbidden]: 'Retain me',
    },
    rows: ['first', 2],
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        profile: {
          type: 'object',
          properties: { enabled: { type: 'boolean' } },
          if: { properties: { enabled: { const: true } } },
          // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional keyword.
          then: { properties: { permitted: { type: 'string' } } },
          unevaluatedProperties: false,
        },
        rows: {
          type: 'array',
          prefixItems: [{ type: 'string' }],
          unevaluatedItems: false,
        },
      },
    },
    uischema: layout(false),
    data,
    translations: {
      en: {
        'profile.error.custom': 'This field is outside the active branch.',
        'rows.error.custom': 'Review the rows.',
      },
    },
  });
  const message = `"${forbidden}": This field is outside the active branch.`;
  const object = form.locator('[data-object-validation]').getByText(message, { exact: true });
  const array = form.getByText('Review the rows.', { exact: true });
  const rejected = form
    .locator('[data-rejected-properties]')
    .and(form.getByRole('img', { name: message, exact: true }));
  try {
    await array.waitFor();
    assert.deepEqual(
      await form.evaluate((el) =>
        el.latestErrors.map(({ keyword, instancePath, params }) => ({
          keyword,
          instancePath,
          params,
        })),
      ),
      [
        {
          keyword: 'unevaluatedProperties',
          instancePath: '/profile',
          params: { unevaluatedProperty: forbidden },
        },
        { keyword: 'unevaluatedItems', instancePath: '/rows', params: { limit: 1 } },
      ],
    );
    assert.equal(await object.count(), 1);
    assert.equal(await form.getByRole('button', { name: 'Add property', exact: true }).count(), 0);
    assert.equal(
      await form.getByRole('button', { name: 'Go to first error', exact: true }).count(),
      0,
    );
    await form.evaluate((el) => {
      el.validationMode = 'ValidateAndHide';
    });
    await object.waitFor({ state: 'hidden' });
    await array.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);

    await form.evaluate((el, ui) => {
      el.uischema = ui;
      el.validationMode = 'ValidateAndShow';
    }, layout(true));
    await assertRejectedPropertyTooltip(page, tag, rejected, message);
    assert.equal(await object.count(), 0);
    const field = form.getByRole('textbox', { name: forbidden, exact: true });
    const row = form.locator('[class$="-additional-properties-item-row"]').filter({
      has: page.getByRole('textbox', { name: forbidden, exact: true }),
    });
    assert.equal(await field.inputValue(), 'Retain me');
    await row.getByRole('button', { name: 'Remove property' }).click();
    await rejected.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      profile: { enabled: true, permitted: 'Evaluated by the active branch' },
      rows: data.rows,
    });
    await array.waitFor();

    await form
      .locator('[data-tuple-index="1"]')
      .getByRole('button', { name: /^Delete / })
      .click();
    await array.waitFor({ state: 'hidden' });
    await form.evaluate((el) => {
      const next = el.latestData;
      el.data = { ...next, profile: { ...next.profile, enabled: false } };
    });
    const nextMessage = '"permitted": This field is outside the active branch.';
    const nextMarker = form
      .locator('[data-rejected-properties]')
      .and(form.getByRole('img', { name: nextMessage, exact: true }));
    await assertRejectedPropertyTooltip(page, tag, nextMarker, nextMessage);
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      profile: { enabled: false, permitted: 'Evaluated by the active branch' },
      rows: ['first'],
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
