import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const schema = {
  type: 'object',
  definitions: { codeLimit: { maxLength: 1 } },
  properties: {
    rows: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          code: { allOf: [{ type: 'string', title: 'Code' }, { $ref: '#/definitions/codeLimit' }] },
          number: { type: 'integer', anyOf: [{ maximum: 10 }, { minimum: 20 }] },
          locked: { allOf: [{ type: 'string', readOnly: true }, { maxLength: 5 }] },
        },
      },
    },
  },
};
const data = { rows: [{ code: 'a', number: 5, locked: 'fixed' }] };
const alternativeMessage = 'Use a quantity of ten or less, or twenty or more.';

async function checkCells(page, tag, agGrid) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    locale: 'en',
    translations: { en: { 'error.anyOf': alternativeMessage } },
    config: { restrict: true, separateReadonlyFromDisabled: true },
    uischema: {
      type: 'Control',
      scope: '#/properties/rows',
      options: {
        ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
        columnDefs: ['code', 'number', 'locked'].map((field) => ({ field })),
        cells: {
          code: { placeholder: 'Code' },
          number: { placeholder: 'Quantity' },
          locked: { placeholder: 'Locked' },
        },
      },
    },
  });
  const code = form.getByPlaceholder('Code', { exact: true });
  const number = form.getByPlaceholder('Quantity', { exact: true });
  const locked = form.getByPlaceholder('Locked', { exact: true });
  const latest = () => form.evaluate((el) => el.latestData.rows[0]);
  try {
    await code.waitFor({ timeout: 5000 });
    assert.equal(await locked.isEditable(), false);
    await code.fill('😀');
    await code.fill('😀b');
    assert.equal(await code.inputValue(), '😀');
    await code.press('Tab');
    assert.deepEqual(await latest(), { ...data.rows[0], code: '😀' });

    await number.fill('25');
    await number.press('Tab');
    assert.equal((await latest()).number, 25);
    await number.fill('15');
    await number.press('Tab');
    assert.equal((await latest()).number, 15);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors.map(({ keyword }) => keyword)), [
      'maximum',
      'minimum',
      'anyOf',
    ]);
    const feedback = form.getByRole('button', {
      name: `Validation error: ${alternativeMessage}`,
      exact: true,
    });
    await feedback.waitFor({ timeout: 5000 });
    await number.fill('5');
    await number.press('Tab');
    await feedback.waitFor({ state: 'hidden' });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testScalarCompositionCells(page, tag) {
  await checkCells(page, tag, false);
  if (tag === 'jsonforms-vue-vuetify') await checkCells(page, tag, true);
}
