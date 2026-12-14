import assert from 'node:assert/strict';

export async function testMixedSelection(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: 'object',
      properties: { value: { type: ['string', 'boolean', 'null'], default: 'authored default' } },
    };
    form.uischema = {
      type: 'Control',
      scope: '#/properties/value',
      label: 'Mixed field',
      options: { confirmation: { typeChange: 'always' } },
    };
    form.data = { value: false };
    form.addEventListener('change', ({ detail }) => {
      const [change] = Array.isArray(detail) ? detail : [detail];
      form.mixedSelectionData = change.data;
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
  const selector = form.getByRole('combobox', { name: 'Mixed field' });
  const dialog = form.getByRole('dialog', { name: 'Change value type?' });
  await selector.waitFor();
  const selectType = async (type) => {
    if (tag.endsWith('vuetify')) {
      await selector.press('Enter');
      await page.getByRole('option', { name: type, exact: true }).click();
    } else {
      await selector.selectOption({ label: type });
    }
  };
  const readValue = () => form.evaluate((element) => element.mixedSelectionData.value);

  await selectType('boolean');
  assert.equal(await dialog.count(), 0);
  assert.equal(await readValue(), false);
  await selectType('string');
  await dialog.waitFor();
  assert.equal(await readValue(), false);
  await dialog.getByRole('button', { name: 'Cancel' }).press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await readValue(), false);

  await selectType('string');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await readValue(), 'authored default');

  await selectType('null');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await readValue(), null);
  await form.evaluate((element) => element.remove());
}
