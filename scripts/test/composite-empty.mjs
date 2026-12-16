import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

function emptyFixture(modern) {
  const phoneSchema = (definition) => ({
    $ref: `#/definitions/${definition}`,
    allOf: [{ $ref: '#/definitions/matchingPhones' }],
  });
  const prefix = [phoneSchema('tuplePhones'), { type: 'string' }];
  return {
    schema: {
      $schema: modern
        ? 'https://json-schema.org/draft/2020-12/schema'
        : 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      definitions: {
        tuplePhones: { type: 'array', title: 'Tuple phones', items: { type: 'string' } },
        tablePhones: { type: 'array', title: 'Table phones', items: { type: 'string' } },
        matchingPhones: { contains: { const: '555' }, minContains: 0 },
      },
      properties: {
        tuple: { type: 'array', ...(modern ? { prefixItems: prefix } : { items: prefix }) },
        table: {
          type: 'array',
          items: { type: 'object', properties: { phones: phoneSchema('tablePhones') } },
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

async function openDetail(page, form, label) {
  await form.getByRole('button', { name: `Edit ${label}`, exact: true }).click();
  return page.getByRole('dialog', { name: `Edit ${label}`, exact: true });
}

const dataOf = (form) => form.evaluate((el) => el.latestData);
const apply = (dialog) => dialog.getByRole('button', { name: 'Apply', exact: true }).click();
const setRestrict = (form, restrict) =>
  form.evaluate((el, restrict) => {
    el.config = { ...el.config, restrict };
  }, restrict);

async function checkTightenedRestriction(form, dialog) {
  const before = await dataOf(form);
  const warning = dialog.getByText(
    'The form settings no longer allow this change. Edit the draft or cancel.',
  );
  await setRestrict(form, true);
  await apply(dialog);
  await warning.waitFor({ timeout: 5000 });
  assert.deepEqual(await dataOf(form), before);
  await setRestrict(form, false);
  await warning.waitFor({ state: 'hidden' });
}

async function clearContents(page, form, label, restricted, changePolicy = false) {
  const dialog = await openDetail(page, form, label);
  const clear = dialog.getByRole('button', { name: 'Clear', exact: true });
  await clear.waitFor();
  if (restricted) {
    assert.equal(await clear.isDisabled(), true, label);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  } else {
    await clear.click({ timeout: 5000 }).catch(async (error) => {
      throw new Error(`${label}: ${await dialog.innerText()}`, { cause: error });
    });
    if (changePolicy) await checkTightenedRestriction(form, dialog);
    await apply(dialog);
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
        await setRestrict(form, false);
        for (const label of labels) await clearContents(page, form, label, false, true);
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
  await testStagedRemove(page, tag);
  await testReadonlyReferences(page, tag);
  if (tag.endsWith('-vuetify')) await testGridEmpty(page, tag);
}

async function testReadonlyReferences(page, tag) {
  const fixture = emptyFixture(true);
  fixture.config.separateReadonlyFromDisabled = true;
  fixture.schema.properties.tuple.prefixItems[0].readOnly = true;
  fixture.schema.properties.table.items.properties.phones.readOnly = true;
  const form = await mountTemplateForm(page, tag, fixture);
  try {
    for (const label of ['Tuple phones', 'Table phones']) {
      const dialog = await openDetail(page, form, label);
      const clear = dialog.getByRole('button', { name: 'Clear', exact: true });
      assert.equal(await clear.isDisabled(), true);
      const input = dialog.getByRole('textbox');
      assert.equal(await input.isEditable(), false);
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
    }
    assert.deepEqual(await dataOf(form), fixture.data);
    await form.evaluate((el) => (el.config = { ...el.config, readonly: false }));
    for (const label of ['Tuple phones', 'Table phones']) {
      await clearContents(page, form, label, false);
    }
    assert.deepEqual(await dataOf(form), { tuple: [[], 'keep'], table: [{ phones: [] }] });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testGridEmpty(page, tag) {
  const fixture = emptyFixture(true);
  fixture.schema.definitions.matchingPhones.minContains = 1;
  fixture.uischema.elements = [fixture.uischema.elements[1]];
  fixture.uischema.elements[0].options.variant = 'ag-grid';
  const form = await mountTemplateForm(page, tag, fixture);
  try {
    await clearContents(page, form, 'Table phones', true);
    assert.deepEqual(await dataOf(form), fixture.data);
    await setRestrict(form, false);
    await clearContents(page, form, 'Table phones', false, true);
    assert.deepEqual((await dataOf(form)).table, [{ phones: [] }]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testStagedRemove(page, tag) {
  const fixture = emptyFixture(true);
  fixture.config.restrict = false;
  fixture.schema.properties.table.items.minProperties = 1;
  fixture.uischema.elements[1].options.cells.phones.showRemoveButton = true;
  const form = await mountTemplateForm(page, tag, fixture);
  try {
    const dialog = await openDetail(page, form, 'Table phones');
    await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
    await checkTightenedRestriction(form, dialog);
    await apply(dialog);
    await dialog.waitFor({ state: 'hidden' });
    assert.deepEqual((await dataOf(form)).table, [{}]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
