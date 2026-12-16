import assert from 'node:assert/strict';
import metaschema from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/schema.json' with { type: 'json' };
import { selectOneOf } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const itemType = (form) =>
  form.locator('[data-mixed-type-select] :is(input, button)[role="combobox"]');

async function testTypedMixedItems(page, tag, type) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'array', items: { type: ['boolean', 'null'] } },
    uischema: { type, scope: '#', label: 'Mixed values' },
    data: [false, true],
  });
  if (type === 'ListWithDetail') await form.locator('[data-array-item="0"]').click();
  await selectOneOf(page, itemType(form), 'null');
  assert.deepEqual(await form.evaluate((el) => el.latestData), [null, true]);
  await form.evaluate((el) => el.remove());
}

export async function testMetaschemaArrays(page, tag) {
  for (const keyword of ['allOf', 'anyOf', 'oneOf']) {
    const form = await mountTemplateForm(page, tag, {
      schema: metaschema,
      uischema: { type: 'Control', scope: `#/properties/${keyword}`, label: 'Subschemas' },
      data: { [keyword]: [false] },
    });
    await form.getByRole('button', { name: 'Add to Subschemas button' }).waitFor();
    assert.equal(await form.getByRole('table').count(), 0, keyword);
    await form.locator('[data-array-item="0"]').waitFor();
    await itemType(form).waitFor();
    assert.deepEqual(await form.evaluate((el, key) => el.latestData[key], keyword), [false]);
    await form.evaluate((el) => el.remove());
  }

  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            anyOf: [
              { type: 'string', enum: ['string', 'number'] },
              { type: 'array', items: { type: 'string' } },
            ],
          },
        },
      },
    },
    uischema: { type: 'Control', scope: '#', options: { table: true } },
    data: [{ type: 'string' }],
  });
  await form.getByRole('table').waitFor();
  await form
    .locator('[data-array-table-row="0"] td')
    .first()
    .locator('button:visible, input:visible, [role="combobox"]:visible')
    .first()
    .waitFor({ timeout: 5000 });
  assert.equal(await form.getByText('No applicable renderer found.').count(), 0);
  await form.evaluate((el) => el.remove());

  await testTypedMixedItems(page, tag, 'Control');
  await testTypedMixedItems(page, tag, 'ListWithDetail');
}
