import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const schema = {
  type: 'object',
  properties: { values: { type: 'array', items: true } },
};
const uischema = {
  type: 'Control',
  scope: '#/properties/values',
  label: 'Flexible values',
  options: { showSortButtons: true },
};
const config = { jsonformsExtended: { mixed: { collapsed: true } } };
const itemType = (form) =>
  form.locator('[id$="-input-selector"], [id$="-tree-input-selector"], [id$="-type"]');
const removeForm = (form) => form.evaluate((el) => el.remove());

async function assertData(page, form, expected) {
  const element = await form.elementHandle();
  try {
    await page.waitForFunction(
      ([element, expected]) =>
        JSON.stringify(element.latestData?.values) === JSON.stringify(expected),
      [element, expected],
    );
  } finally {
    await element.dispose();
  }
}

async function checkMixedItem(page, tag, value) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    config,
    data: { values: [value] },
  });
  // The first array item is already expanded. Its mixed editor starts collapsed.
  const selector = itemType(form).filter({ visible: true }).first();
  await selector.waitFor();
  const type = await selector.evaluate((element) =>
    element instanceof HTMLSelectElement
      ? element.selectedOptions[0]?.textContent.trim()
      : element
          .closest('.v-select')
          ?.querySelector('.v-select__selection-text')
          ?.textContent.trim(),
  );
  assert.equal(type?.toLowerCase(), Array.isArray(value) ? 'array' : 'object');
  const expand = tag.endsWith('antdv')
    ? form.locator('details.jsonforms-antdv-mixed-tree-panel > summary')
    : form.getByRole('button', { name: 'Expand editor', exact: true });
  await expand.click();
  await form.getByPlaceholder('Search tree...').waitFor();
  assert.equal(await form.getByText('No applicable renderer found.').count(), 0);
  await assertData(page, form, [value]);
  await removeForm(form);
}

async function checkArrayActions(page, tag) {
  const first = { title: 'First' };
  const second = ['Second'];
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema,
    config,
    data: { values: [first, second] },
  });
  await form.getByRole('button', { name: 'Move item down', exact: true }).first().click();
  await assertData(page, form, [second, first]);
  await form.getByRole('button', { name: 'Add to Flexible values button', exact: true }).click();
  await assertData(page, form, [second, first, {}]);
  await form.getByRole('button', { name: 'Delete button', exact: true }).last().click();
  if (tag.endsWith('vuetify')) await form.getByRole('button', { name: 'Yes', exact: true }).click();
  await assertData(page, form, [second, first]);
  await removeForm(form);
}

async function checkRegisteredListDetail(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: { ...uischema, type: 'ListWithDetail' },
    uischemas: [
      {
        tester: '() => 5',
        uischema: { type: 'Label', text: 'Registry details for the selected item' },
      },
    ],
    data: { values: [{ title: 'Original' }] },
  });
  await form.locator('[data-array-item="0"]').click();
  await form.getByText('Registry details for the selected item', { exact: true }).waitFor();
  assert.equal(await itemType(form).count(), 0);
  await assertData(page, form, [{ title: 'Original' }]);
  await removeForm(form);
}

export async function testUnrestrictedArray(page, tag) {
  await checkMixedItem(page, tag, [[]]);
  await checkMixedItem(page, tag, { title: 'Retained' });
  await checkArrayActions(page, tag);
  await checkRegisteredListDetail(page, tag);
}
