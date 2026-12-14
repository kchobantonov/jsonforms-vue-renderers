import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { selectOneOf } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';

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
  const selectType = (type) => selectOneOf(page, selector, type);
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
  await testMixedSelectorClearing(page, tag);
}

async function testMixedSelectorClearing(page, tag) {
  const options = { confirmation: { typeChange: 'never' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      required: ['value'],
      properties: { value: { type: ['string', 'boolean', 'object', 'null'] } },
    },
    uischema: { type: 'Control', scope: '#/properties/value', label: 'Mixed field', options },
    data: { value: false },
  });
  const selector = form.getByRole('combobox', { name: 'Mixed field', exact: true });
  const clear = form
    .locator('[data-mixed-type-select]')
    .getByRole('button', { name: 'Clear value' });
  try {
    await selector.waitFor();
    await form.evaluate((element) => (element.readonly = true));
    await clear.waitFor({ state: 'detached' });
    await form.evaluate((element) => {
      element.readonly = false;
      element.uischema = {
        ...element.uischema,
        options: { ...element.uischema.options, clearable: false },
      };
    });
    await selector.waitFor();
    await clear.waitFor({ state: 'detached' });
    await form.evaluate((element, options) => {
      element.uischema = { ...element.uischema, options };
    }, options);
    await clear.waitFor();
    await selector.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    const focused = selector.and(page.locator(':focus'));
    await focused.waitFor();
    await clear.waitFor({ state: 'detached' });
    const readData = () => form.evaluate((element) => element.latestData);
    assert.deepEqual(await readData(), {});
    assert.notEqual(await selector.getAttribute('aria-expanded'), 'true');
    assert.ok(
      await form.evaluate((element) =>
        element.latestErrors?.some(({ keyword }) => keyword === 'required'),
      ),
    );
    assert.equal(await selector.getAttribute('aria-invalid'), 'true');
    if (tag.endsWith('-vuetify')) {
      const inputWidth = await selector.evaluate(
        (input) => input.closest('.v-field').getBoundingClientRect().width,
      );
      assert.ok(Math.abs(inputWidth - (await form.boundingBox()).width) < 20);
    }

    await selectOneOf(page, selector, 'object');
    await form.getByPlaceholder('Search tree...').waitFor();
    await selector.focus();
    await activateClear(page, clear, 'Space');
    await focused.waitFor();
    await clear.waitFor({ state: 'detached' });
    assert.deepEqual(await readData(), {});
    assert.notEqual(await selector.getAttribute('aria-expanded'), 'true');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
