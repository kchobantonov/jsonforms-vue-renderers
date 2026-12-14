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
  if (tag === 'jsonforms-vue-vuetify') await checkRowSlots(page, tag, true);
}
