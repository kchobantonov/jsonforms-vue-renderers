import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

function emptyFixture(modern) {
  const phoneSchema = (title) => ({
    type: 'array',
    title,
    items: { type: 'string' },
    allOf: [{ $ref: '#/definitions/matchingPhones' }],
  });
  const prefix = [phoneSchema('Tuple phones'), { type: 'string' }];
  return {
    schema: {
      $schema: modern
        ? 'https://json-schema.org/draft/2020-12/schema'
        : 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      definitions: { matchingPhones: { contains: { const: '555' }, minContains: 0 } },
      properties: {
        tuple: { type: 'array', ...(modern ? { prefixItems: prefix } : { items: prefix }) },
        table: {
          type: 'array',
          items: { type: 'object', properties: { phones: phoneSchema('Table phones') } },
        },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/tuple', options: { showEmptyButton: true } },
        {
          type: 'Control',
          scope: '#/properties/table',
          options: { table: true, cells: { phones: { showEmptyButton: true } } },
        },
      ],
    },
    config: { restrict: true, jsonformsExtended: { confirmation: { default: 'never' } } },
    data: { tuple: [['555'], 'keep'], table: [{ phones: ['555'] }] },
  };
}

async function clearContents(page, form, label, restricted) {
  await form.getByRole('button', { name: `Edit ${label}`, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: `Edit ${label}`, exact: true });
  const clear = dialog.getByRole('button', { name: 'Clear', exact: true });
  await clear.waitFor();
  assert.equal(await clear.isDisabled(), restricted, label);
  if (restricted) {
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  } else {
    await clear.click();
    await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
  }
  await dialog.waitFor({ state: 'hidden' });
}

export async function testCompositeEmptyDialect(page, tag) {
  const labels = ['Tuple phones', 'Table phones'];
  for (const modern of [false, true]) {
    const fixture = emptyFixture(modern);
    const form = await mountTemplateForm(page, tag, fixture);
    try {
      for (const label of labels) await clearContents(page, form, label, !modern);
      if (!modern) {
        assert.deepEqual(await form.evaluate((el) => el.latestData), fixture.data);
        await form.evaluate((el) => {
          el.config = { ...el.config, restrict: false };
        });
        for (const label of labels) await clearContents(page, form, label, false);
      }
      assert.deepEqual(await form.evaluate((el) => el.latestData), {
        tuple: [[], 'keep'],
        table: [{ phones: [] }],
      });
      const errors = await form.evaluate((el) =>
        el.latestErrors
          .filter(({ keyword }) => keyword === 'contains')
          .map(({ instancePath }) => instancePath),
      );
      assert.deepEqual(errors.sort(), modern ? [] : ['/table/0/phones', '/tuple/0']);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}
