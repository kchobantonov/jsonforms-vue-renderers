import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const clearLabel = 'Изчисти избора';
const samples = [
  { kind: 'enum', presentation: 'dropdown', value: false },
  { kind: 'oneOf', presentation: 'dropdown', value: '' },
  { kind: 'enum', presentation: 'search', value: 0 },
  { kind: 'oneOf', presentation: 'search', value: null },
  { kind: 'enum', presentation: 'radio', value: 0 },
  { kind: 'oneOf', presentation: 'radio', value: false },
  { kind: 'enum', presentation: 'table', value: 0 },
  { kind: 'oneOf', presentation: 'table', value: false },
  { kind: 'enum', presentation: 'dropdown', value: 'Imported value', unlisted: true },
];

function getChoiceInput(form, presentation, tag) {
  if (presentation !== 'radio' && tag.endsWith('vuetify')) {
    return form.locator('input[role="combobox"]').first();
  }
  return form.getByRole(presentation === 'radio' ? 'radio' : 'combobox').first();
}

async function verifyChoiceClear(page, tag, { kind, presentation, value, unlisted }) {
  const grid = presentation === 'grid';
  const table = presentation === 'table' || grid;
  const property =
    kind === 'oneOf'
      ? {
          oneOf: [
            { const: value, title: 'Selected value' },
            { const: 'other', title: 'Other value' },
          ],
        }
      : { enum: [unlisted ? 'Listed value' : value, 'other'] };
  const row = { type: 'object', required: ['value'], properties: { value: property } };
  const options = {
    autocomplete: presentation === 'search',
    ...(presentation === 'radio' ? { format: 'radio' } : {}),
  };
  const form = await mountTemplateForm(page, tag, {
    schema: table ? { type: 'array', items: row } : row,
    data: table ? [{ value }] : { value },
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            ...(grid ? { variant: 'ag-grid', agGridOptions: { animateRows: false } } : {}),
            cells: { value: options },
          },
        }
      : { type: 'Control', scope: '#/properties/value', label: 'Test choice', options },
    translations: { bg: { 'control.clearValue': clearLabel } },
    locale: 'bg',
  });
  const combobox = getChoiceInput(form, presentation, tag);
  const clear = form.getByRole('button', { name: clearLabel, exact: true });
  try {
    await combobox.waitFor();
    await clear.waitFor();
    if (!table) {
      await form.evaluate((element) => {
        element.readonly = true;
      });
      await clear.waitFor({ state: 'detached' });
      await form.evaluate((element, options) => {
        element.readonly = false;
        element.uischema = { ...element.uischema, options: { ...options, clearable: false } };
      }, options);
      await combobox.waitFor();
      await clear.waitFor({ state: 'detached' });
      await form.evaluate((element, options) => {
        element.uischema = { ...element.uischema, options };
      }, options);
    }
    await page.mouse.move(0, 0);
    await clear.waitFor();
    await waitForClearVisibility(page, clear, false);
    await combobox.hover({ force: true });
    await waitForClearVisibility(page, clear, true);
    await page.mouse.move(0, 0);
    await combobox.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(
      page,
      clear,
      presentation === 'radio' || presentation === 'search' ? 'Space' : 'Enter',
    );
    await combobox.and(page.locator(':focus')).waitFor();
    await clear.waitFor({ state: 'detached' });
    if (presentation === 'radio')
      assert.equal(await form.getByRole('radio', { checked: true }).count(), 0);

    const retainsEmpty = grid && value !== '';
    const expectedError = retainsEmpty ? kind : 'required';
    const expectedData = retainsEmpty ? [{ value: '' }] : table ? [{}] : {};
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction(
        ({ el, keyword }) => el.latestErrors?.some((error) => error.keyword === keyword),
        { el: handle, keyword: expectedError },
      );
      assert.deepEqual(await form.evaluate((element) => element.latestData), expectedData);
    } finally {
      await handle.dispose();
    }
  } catch (error) {
    throw new Error(`${tag} ${kind} ${presentation} clearing (${JSON.stringify(value)})`, {
      cause: error,
    });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testChoiceClearing(page, tag) {
  for (const sample of samples) await verifyChoiceClear(page, tag, sample);
  if (tag.endsWith('vuetify')) {
    await verifyChoiceClear(page, tag, { kind: 'enum', presentation: 'grid', value: false });
    await verifyChoiceClear(page, tag, { kind: 'oneOf', presentation: 'grid', value: 0 });
    await verifyChoiceClear(page, tag, { kind: 'enum', presentation: 'grid', value: '' });
  }
}

export async function testChoiceClearingTouch(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { choice: { enum: ['First', 'Second'] } } },
    data: { choice: 'First' },
    uischema: { type: 'Control', scope: '#/properties/choice', options: { format: 'radio' } },
  });
  const field = form.getByRole('radio', { name: 'First', exact: true });
  const clear = form.getByRole('button', { name: 'Clear value', exact: true });
  try {
    assert.ok(await page.evaluate(() => matchMedia('(hover: none)').matches));
    await field.waitFor();
    await waitForClearVisibility(page, clear, false);
    await field.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    await clear.waitFor({ state: 'detached' });
    assert.ok(!(await field.isChecked()));
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
