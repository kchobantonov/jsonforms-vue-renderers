import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const items = {
  words: { type: 'string', minLength: 1 },
  numbers: { type: 'integer', allOf: [{ minimum: 1 }, { maximum: 20 }] },
  locked: { type: 'string', readOnly: true },
};
const original = { words: ['first', 'second'], numbers: [5, 7], locked: ['unchanged'] };

async function checkRowSlots(page, tag, agGrid) {
  const fields = Object.keys(items);
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: Object.fromEntries(
        fields.map((field) => [field, { type: 'array', items: items[field] }]),
      ),
    },
    data: original,
    config: { restrict: true, separateReadonlyFromDisabled: true },
    uischema: {
      type: 'VerticalLayout',
      elements: fields.map((field) => ({
        type: 'Control',
        scope: `#/properties/${field}`,
        options: {
          ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
          columnDefs: [{ field: 'value', scope: '#', headerName: field }],
          cells: { value: { placeholder: field } },
        },
      })),
    },
  });
  const word = form.getByPlaceholder('words', { exact: true }).first();
  const number = form.getByPlaceholder('numbers', { exact: true }).first();
  const locked = form.getByPlaceholder('locked', { exact: true });
  const current = () =>
    form.evaluate((el) => ({
      ...el.latestData,
      keepsWordSlot: Object.hasOwn(el.latestData.words, 0),
      keepsNumberSlot: Object.hasOwn(el.latestData.numbers, 0),
    }));
  try {
    assert.equal(await locked.isEditable(), false);
    await word.fill('');
    await word.press('Tab');
    assert.deepEqual(await current(), {
      ...original,
      words: ['', 'second'],
      keepsWordSlot: true,
      keepsNumberSlot: true,
    });

    await number.fill('');
    await number.press('Tab');
    assert.equal(await number.inputValue(), '');
    await form.getByRole('button', { name: /Enter a complete number/ }).waitFor();
    assert.deepEqual(await current(), {
      ...original,
      words: ['', 'second'],
      keepsWordSlot: true,
      keepsNumberSlot: true,
    });
    await number.fill('9');
    await number.press('Tab');
    assert.deepEqual((await current()).numbers, [9, 7]);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testRowSlots(page, tag) {
  await checkRowSlots(page, tag, false);
  await checkReplacedRowDraft(page, tag, false);
  if (tag === 'jsonforms-vue-vuetify') {
    await checkRowSlots(page, tag, true);
    await checkReplacedRowDraft(page, tag, true);
  }
}

async function checkReplacedRowDraft(page, tag, agGrid) {
  const first = { name: 'shared', note: 'first' };
  const second = { name: 'shared', note: 'second' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, note: { type: 'string' } },
      },
    },
    data: [first, second],
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
        columnDefs: [{ field: 'name' }, { field: 'note' }],
        cells: { name: { placeholder: 'Row name' }, note: { placeholder: 'Row note' } },
      },
    },
  });
  const name = form.getByPlaceholder('Row name', { exact: true }).first();
  try {
    await name.waitFor();
    await name.evaluate((input) => {
      const host = input.getRootNode().host;
      input.value = 'pending';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      host.data = [host.data[1], host.data[0]];
    });
    const host = await form.elementHandle();
    await page.waitForFunction(
      (el) => el.latestData?.[0].note === 'second' && el.latestValidity?.pending === false,
      host,
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData), [second, first]);
    await name.fill('committed');
    await name.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), [
      { ...second, name: 'committed' },
      first,
    ]);

    await name.evaluate((firstInput) => {
      const root = firstInput.getRootNode();
      const input = Array.from(root.querySelectorAll('input[placeholder="Row name"]')).find(
        (editor) => editor.value === 'committed',
      );
      const row = input.closest('tr, [role="row"]');
      const note = row.querySelector('input[placeholder="Row note"]');
      for (const [editor, value] of [
        [input, 'edited name'],
        [note, 'edited note'],
      ]) {
        editor.value = value;
        editor.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      }
    });
    await page.waitForFunction((el) => el.latestValidity?.pending === false, host);
    assert.deepEqual(await form.evaluate((el) => el.latestData), [
      { name: 'edited name', note: 'edited note' },
      first,
    ]);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
