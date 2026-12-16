import assert from 'node:assert/strict';
import { selectOneOf } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const composed = {
  anyOf: [
    { type: 'string', enum: ['string', 'number'] },
    { type: 'array', items: { type: 'string' } },
  ],
};

async function mountCell(page, tag, valueSchema, value) {
  return mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: { value: { title: 'Schema value', ...valueSchema } },
      },
    },
    uischema: { type: 'Control', scope: '#', options: { table: true } },
    data: [{ value }],
  });
}

async function openCell(form, tag) {
  const edit = form.getByRole('button', { name: 'Edit Schema value', exact: true });
  await edit.click({ timeout: 5000 });
  if (tag.endsWith('vuetify'))
    assert.equal(await edit.and(form.locator('button.v-btn')).count(), 1);
  const dialog = form.getByRole('dialog', { name: 'Edit Schema value', exact: true });
  await dialog.waitFor();
  return dialog;
}

export async function testComposedTableCells(page, tag) {
  const form = await mountCell(page, tag, composed, 'string');
  await form.getByRole('table').waitFor();
  const dialog = await openCell(form, tag);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await form.evaluate((el) => el.latestData), [{ value: 'string' }]);
  await form.evaluate((el) => (el.data = [{ value: 42 }]));
  await form
    .locator('[data-array-table-row="0"] td')
    .first()
    .getByRole('button', { name: /^(?:Validation error:|\d+ validation errors)/ })
    .waitFor({ timeout: 5000 });
  await form.evaluate((el) => el.remove());

  const mixed = await mountCell(page, tag, { type: ['boolean', 'null'] }, false);
  await mixed.getByRole('table').waitFor();
  const editor = await openCell(mixed, tag);
  const type = editor.locator('[data-mixed-type-select] :is(input, button)[role="combobox"]');
  await selectOneOf(page, type, 'null');
  assert.deepEqual(await mixed.evaluate((el) => el.latestData), [{ value: false }]);
  await editor.getByRole('button', { name: 'Apply', exact: true }).click();
  await editor.waitFor({ state: 'hidden' });
  assert.deepEqual(await mixed.evaluate((el) => el.latestData), [{ value: null }]);
  await mixed.evaluate((el) => el.remove());
}
