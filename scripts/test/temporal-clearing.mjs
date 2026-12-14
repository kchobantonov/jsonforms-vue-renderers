import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const label = 'Изчисти стойността';
const samples = {
  date: '2026-12-12',
  time: '10:30:00Z',
  'date-time': '2026-12-12T10:30:00Z',
};

async function verifyClear(page, tag, format, value, presentation) {
  const table = presentation !== 'control';
  const grid = presentation === 'grid';
  const item = {
    type: 'object',
    required: ['value'],
    properties: {
      value: { type: 'string', format },
      locked: { type: 'string', format },
    },
  };
  const editable = { placeholder: 'Editable temporal value' };
  const locked = { placeholder: 'Locked temporal value', clearable: false };
  const data = { value, locked: value };
  const form = await mountTemplateForm(page, tag, {
    schema: table ? { type: 'array', items: item } : item,
    data: table ? [data] : data,
    uischema: table
      ? {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
            cells: { value: editable, locked },
            ...(grid ? { variant: 'ag-grid', agGridOptions: { animateRows: false } } : {}),
          },
        }
      : {
          type: 'VerticalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/value', options: editable },
            { type: 'Control', scope: '#/properties/locked', options: locked },
          ],
        },
    locale: 'bg',
    translations: { bg: { 'control.clearValue': label } },
  });
  const field = form.getByPlaceholder(editable.placeholder);
  const clear = form.getByRole('button', { name: label, exact: true });
  try {
    await field.waitFor();
    await page.mouse.move(0, 0);
    await clear.waitFor();
    assert.equal(await clear.count(), 1);
    await waitForClearVisibility(page, clear, false);
    await field.hover();
    await waitForClearVisibility(page, clear, true);
    await page.mouse.move(0, 0);
    if (!table) {
      await form.evaluate((element) => (element.readonly = true));
      await clear.waitFor({ state: 'detached' });
      await form.evaluate((element) => (element.readonly = false));
      await clear.waitFor();
    }
    await field.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    await field.and(page.locator(':focus')).waitFor();
    assert.equal(await field.inputValue(), '');
    await clear.waitFor({ state: 'detached' });

    const retainsEmptyString = grid && format !== 'date';
    const expectedError = retainsEmptyString
      ? { keyword: 'format', instancePath: '/0/value', params: { format } }
      : {
          keyword: 'required',
          instancePath: table ? '/0' : '',
          params: { missingProperty: 'value' },
        };
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction(
        ({ element, expected }) =>
          element.latestErrors?.some(
            (error) =>
              error.keyword === expected.keyword &&
              error.instancePath === expected.instancePath &&
              Object.entries(expected.params).every(([key, value]) => error.params[key] === value),
          ),
        { element: handle, expected: expectedError },
      );
    } finally {
      await handle.dispose();
    }
    const after = retainsEmptyString ? { value: '', locked: value } : { locked: value };
    assert.deepEqual(await form.evaluate((element) => element.latestData), table ? [after] : after);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testTemporalClearing(page, tag) {
  const presentations = tag.endsWith('vuetify')
    ? ['control', 'table', 'grid']
    : ['control', 'table'];
  for (const [format, value] of Object.entries(samples)) {
    for (const presentation of presentations)
      await verifyClear(page, tag, format, value, presentation);
  }
}
