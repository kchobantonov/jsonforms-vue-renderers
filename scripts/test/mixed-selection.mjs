import assert from 'node:assert/strict';
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { selectOneOf } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const libraryButton = {
  'jsonforms-vue-antdv': '.ant-btn',
  'jsonforms-vue-shadcn': '[data-slot="button"]',
  'jsonforms-vue-vuetify': '.v-btn',
};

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
  assert.notEqual(await dialog.evaluate((el) => el.tagName), 'DIALOG');
  assert.equal(await readValue(), false);
  await dialog
    .getByRole('button', { name: 'Cancel' })
    .and(dialog.locator(libraryButton[tag]))
    .press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await selector.and(page.locator(':focus')).waitFor();
  assert.equal(await readValue(), false);

  await selectType('string');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await readValue(), 'authored default');
  assert.equal(
    await form.getByRole('textbox', { name: 'Mixed field', exact: true }).inputValue(),
    'authored default',
  );

  await selectType('null');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await readValue(), null);
  await form.evaluate((element) => element.remove());
  await testMixedConfirmationInCell(page, tag);
  await testMixedPrimitivePresentation(page, tag);
  await testMixedDescriptions(page, tag);
  await testMixedSelectorAccessibility(page, tag);
  await testMixedSelectorClearing(page, tag);
}

async function testMixedConfirmationInCell(page, tag) {
  const initial = [{ setting: { value: 'keep' } }];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: { setting: { type: ['string', 'object'], title: 'Setting' } },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        table: true,
        columnDefs: [{ field: 'setting' }],
        cells: {
          setting: {
            summary: { type: 'Label', text: 'Setting' },
            detail: {
              type: 'Control',
              scope: '#',
              label: 'Setting',
              options: { confirmation: { typeChange: 'always', delete: 'always' } },
            },
          },
        },
      },
    },
    data: initial,
  });
  const committed = () => form.evaluate((el) => el.latestData);
  try {
    await form.getByRole('button', { name: 'Edit Setting' }).press('Enter');
    const editor = form.getByRole('dialog', { name: 'Edit Setting' });
    const selector = editor.getByRole('combobox', { name: 'Setting', exact: true }).first();
    await selector.waitFor();
    const confirm = editor.getByRole('dialog', { name: 'Change value type?' });
    await selectOneOf(page, selector, 'string');
    assert.equal(await confirm.evaluate((el) => el.tagName), 'DIALOG');
    await confirm
      .getByRole('button', { name: 'Cancel' })
      .and(confirm.locator(libraryButton[tag]))
      .press('Escape');
    await selector.and(page.locator(':focus')).waitFor();
    assert.deepEqual(await committed(), initial);

    await selectOneOf(page, selector, 'string');
    await confirm.getByRole('button', { name: 'Confirm' }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.deepEqual(await committed(), initial);
    await editor.getByRole('button', { name: 'Apply', exact: true }).click();
    await editor.waitFor({ state: 'hidden' });
    assert.deepEqual(await committed(), [{ setting: '' }]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testMixedSelectorAccessibility(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      required: ['setting'],
      properties: {
        setting: { type: ['boolean', 'object'], title: 'Hidden setting', minProperties: 1 },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/setting',
      label: false,
      options: { hideRequiredAsterisk: true },
    },
    translations: { bg: { 'mixed.typeLabel': 'Тип на стойността' } },
    data: {},
  });

  const selector = form.getByRole('combobox', { name: 'Value type', exact: true });
  async function assertInvalidSelector(message) {
    await selector.waitFor();
    assert.equal(await selector.getAttribute('aria-required'), 'true');
    assert.equal(await selector.getAttribute('aria-invalid'), 'true');
    const description = await selector.evaluate((input) => {
      const ids = (input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
      return ids.map((id) => input.getRootNode().getElementById(id)?.textContent).join(' ');
    });
    assert.match(description, message);
    assert.deepEqual(
      await selector.evaluate((input) =>
        Array.from(input.labels, (label) => label.textContent.trim()),
      ),
      [],
    );
  }

  try {
    await assertInvalidSelector(/required/i);

    await selectOneOf(page, selector, 'object');
    await form.getByPlaceholder('Search tree...').waitFor();
    await assertInvalidSelector(/1 propert(?:y|ies)/i);

    await form.evaluate((element) => (element.locale = 'bg'));
    await form.getByRole('combobox', { name: 'Тип на стойността', exact: true }).waitFor();

    await form.evaluate((element) => {
      element.uischema = { ...element.uischema, label: 'Named setting' };
    });
    const named = form.getByRole('combobox', { name: 'Named setting', exact: true });
    await named.waitFor();
    assert.equal(await named.getAttribute('aria-required'), 'true');
    const labels = await named.evaluate((input) =>
      Array.from(input.labels, (label) => ({
        text: label.textContent.trim(),
        marker: getComputedStyle(label, '::after').content,
      })),
    );
    assert.deepEqual(
      labels.map(({ text }) => text),
      ['Named setting'],
    );
    assert.ok(labels.every(({ marker }) => !marker.includes('*')));

    await form.evaluate((element) => {
      element.schema = { type: ['boolean', 'null'] };
      element.uischema = { type: 'Control', scope: '#' };
      element.data = false;
    });
    await form.getByRole('combobox', { name: 'Тип на стойността', exact: true }).waitFor();
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testMixedPrimitivePresentation(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      required: ['value'],
      properties: {
        value: {
          type: ['boolean', 'string', 'null'],
          not: { const: true },
          description: 'Choose the setting for this field.',
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/value',
      label: 'Mixed setting',
      options: { showUnfocusedDescription: true },
    },
    data: {},
  });
  const combo = form.getByRole('combobox', { name: 'Mixed setting', exact: true });
  const checkbox = form.getByRole('checkbox');
  const row = form.locator('.jsonforms-mixed-type-row');
  const feedback = form.getByText('Choose the setting for this field.', { exact: true });
  const selectorBox = row.locator('.ant-select-selector, .v-field, [data-slot="select-trigger"]');

  async function assertAligned() {
    const selector = await selectorBox.boundingBox();
    const toggle = await checkbox.evaluate((element) => {
      const box = element.closest('.v-selection-control__input') ?? element;
      return box.getBoundingClientRect().toJSON();
    });
    assert.ok(selector.x + selector.width <= toggle.x);
    assert.ok(
      Math.abs(selector.y + selector.height / 2 - toggle.y - toggle.height / 2) <= 2,
      `Selector and checkbox must share a center: ${JSON.stringify({ selector, toggle })}`,
    );
    assert.ok((await feedback.boundingBox()).y >= selector.y + selector.height);
    assert.equal(await form.getByText(/^Mixed setting\s*\*?$/, { exact: true }).count(), 1);
  }

  try {
    await combo.waitFor();
    await feedback.waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});
    assert.equal(await combo.getAttribute('aria-invalid'), 'true');
    assert.ok(await combo.getAttribute('aria-describedby'));
    assert.equal(await checkbox.count(), 0);
    const emptyWidth = (await selectorBox.boundingBox()).width;
    assert.ok(emptyWidth >= (await row.boundingBox()).width - 2);

    await selectOneOf(page, combo, 'boolean');
    await checkbox.waitFor();
    assert.ok((await selectorBox.boundingBox()).width < emptyWidth);
    assert.equal(await checkbox.isChecked(), false);
    await assertAligned();

    await checkbox.check();
    const handle = await form.elementHandle();
    try {
      await page.waitForFunction(
        (el) => el.latestErrors?.some(({ keyword }) => keyword === 'not'),
        handle,
      );
    } finally {
      await handle.dispose();
    }
    await assertAligned();
    await form.evaluate((el) => (el.readonly = true));
    assert.ok(await checkbox.isDisabled());
    await assertAligned();
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testMixedDescriptions(page, tag) {
  const description = 'Choose or edit an option.';
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { value: { type: ['boolean', 'object'], description } },
    },
    uischema: { type: 'Control', scope: '#/properties/value', label: 'Mixed help' },
    data: { value: false },
  });
  const combo = form.getByRole('combobox', { name: 'Mixed help', exact: true });
  const hint = form.getByText(description, { exact: true }).filter({ visible: true });
  const checkbox = form.getByRole('checkbox');
  try {
    await combo.waitFor();
    await hint.waitFor({ state: 'hidden' });
    await combo.focus();
    await hint.waitFor();
    await checkbox.focus();
    await hint.waitFor();
    await checkbox.blur();
    await hint.waitFor({ state: 'hidden' });

    await selectOneOf(page, combo, 'object');
    await form.getByPlaceholder('Search tree...').waitFor();
    await combo.focus();
    await hint.waitFor();
    await combo.blur();
    await hint.waitFor({ state: 'hidden' });

    await form.evaluate((el) => {
      el.config = { ...el.config, showUnfocusedDescription: true };
    });
    await hint.waitFor();
    await form.evaluate((el) => {
      el.uischema = { ...el.uischema, options: { showUnfocusedDescription: false } };
    });
    await hint.waitFor({ state: 'hidden' });
  } finally {
    await form.evaluate((el) => el.remove());
  }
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
