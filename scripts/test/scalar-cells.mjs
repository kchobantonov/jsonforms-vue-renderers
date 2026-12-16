import assert from 'node:assert/strict';
import { testReadonlyChoiceInspection } from './choice-identity.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  definitions: {
    codeLimit: { maxLength: 1 },
    plainText: { type: 'string' },
    quantity: { type: 'integer' },
  },
  properties: {
    rows: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          code: { allOf: [{ type: 'string', title: 'Code' }, { $ref: '#/definitions/codeLimit' }] },
          number: { type: 'integer', anyOf: [{ maximum: 10 }, { minimum: 20 }] },
          locked: { allOf: [{ type: 'string', readOnly: true }, { maxLength: 5 }] },
          plain: { $ref: '#/definitions/plainText', readOnly: true },
          lockedNumber: { $ref: '#/definitions/quantity', allOf: [{ readOnly: true }] },
          formattedNumber: { type: 'integer', readOnly: true },
          referenceCode: {
            $ref: '#/definitions/plainText',
            allOf: [{ maxLength: 2 }],
          },
        },
      },
    },
  },
};
const data = {
  rows: [
    {
      code: 'a',
      number: 5,
      locked: 'fixed',
      plain: 'original',
      lockedNumber: 12,
      formattedNumber: 24,
      referenceCode: 'ok',
    },
  ],
};
const alternativeMessage = 'Use a quantity of ten or less, or twenty or more.';

const describedByText = (field) =>
  field.evaluate((input) => {
    const root = input.getRootNode();
    return (input.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => root.getElementById(id)?.textContent ?? '')
      .join(' ');
  });

async function checkCells(page, tag, agGrid) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    locale: 'en',
    translations: { en: { 'error.anyOf': alternativeMessage } },
    config: { restrict: true, separateReadonlyFromDisabled: true },
    uischema: {
      type: 'Control',
      scope: '#/properties/rows',
      options: {
        ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
        columnDefs: Object.keys(data.rows[0]).map((field) => ({ field })),
        cells: {
          code: { placeholder: 'Code' },
          number: { placeholder: 'Quantity' },
          locked: { placeholder: 'Locked' },
          plain: { placeholder: 'Plain locked value' },
          lockedNumber: { placeholder: 'Locked quantity', step: 2, clearable: true },
          formattedNumber: { placeholder: 'Locked formatted quantity', format: true, step: 2 },
          referenceCode: { placeholder: 'Referenced code' },
        },
      },
    },
  });
  const code = form.getByPlaceholder('Code', { exact: true });
  const number = form.getByPlaceholder('Quantity', { exact: true });
  const locked = form.getByPlaceholder('Locked', { exact: true });
  const plain = form.getByPlaceholder('Plain locked value', { exact: true });
  const latest = () => form.evaluate((el) => el.latestData.rows[0]);
  try {
    await code.waitFor({ timeout: 5000 });
    assert.equal(await locked.isEditable(), false);
    assert.equal(await plain.isEditable(), false);
    assert.equal(await plain.isEnabled(), true);
    await plain.focus();
    assert.equal(
      await plain.evaluate((input) => input.getRootNode().activeElement === input),
      true,
    );
    for (const [field, placeholder] of [
      ['lockedNumber', 'Locked quantity'],
      ['formattedNumber', 'Locked formatted quantity'],
    ]) {
      const input = form.getByPlaceholder(placeholder, { exact: true });
      assert.equal(await input.isEditable(), false);
      assert.equal(await input.isEnabled(), true);
      await input.focus();
      assert.equal(
        await input.evaluate((element) => element.getRootNode().activeElement === element),
        true,
      );
      for (const key of ['ArrowUp', 'ArrowDown', '9']) {
        await input.press(key);
        assert.equal(await input.inputValue(), String(data.rows[0][field]));
      }
      await input.press('Tab');
      assert.equal((await latest())[field], data.rows[0][field]);
    }
    await code.fill('😀');
    await code.fill('😀b');
    assert.equal(await code.inputValue(), '😀');
    await code.press('Tab');
    assert.deepEqual(await latest(), { ...data.rows[0], code: '😀' });

    await number.fill('25');
    await number.press('Tab');
    assert.equal((await latest()).number, 25);
    await number.fill('15');
    await number.press('Tab');
    assert.equal((await latest()).number, 15);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors.map(({ keyword }) => keyword)), [
      'maximum',
      'minimum',
      'anyOf',
    ]);
    const feedback = form.getByRole('button', {
      name: `Validation error: ${alternativeMessage}`,
      exact: true,
    });
    await feedback.waitFor({ timeout: 5000 });
    assert.ok((await describedByText(number)).includes(alternativeMessage));
    await form.evaluate((el) => {
      el.translations = { en: { 'composition.noMatch': 'Quantity must match one alternative.' } };
    });
    const summary = form.getByRole('button', {
      name: 'Validation error: Quantity must match one alternative.',
      exact: true,
    });
    await summary.waitFor();
    assert.ok((await describedByText(number)).includes('Quantity must match one alternative.'));
    await number.fill('5');
    await number.press('Tab');
    await summary.waitFor({ state: 'hidden' });
    assert.ok(!(await describedByText(number)).includes('Quantity must match one alternative.'));

    await number.fill('5.5');
    assert.equal(await number.getAttribute('aria-invalid'), 'true');
    assert.match(await describedByText(number), /Enter a whole number/);
    assert.equal((await latest()).number, 5);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
    await number.fill('5');
    assert.ok(!(await describedByText(number)).includes('Enter a whole number'));

    await form.evaluate((el) => {
      const { options } = el.uischema;
      const cells = { ...options.cells, plain: { ...options.cells.plain, readonly: false } };
      el.uischema = { ...el.uischema, options: { ...options, cells } };
    });
    assert.equal(await plain.isEditable(), true);
    await plain.fill('allowed');
    await plain.press('Tab');
    assert.equal((await latest()).plain, 'allowed');

    const referenceCode = form.getByPlaceholder('Referenced code', { exact: true });
    await referenceCode.fill('😀a');
    assert.equal(await referenceCode.inputValue(), '😀a');
    await referenceCode.fill('😀ab');
    assert.equal(await referenceCode.inputValue(), '😀a');
    await referenceCode.press('Tab');
    assert.equal((await latest()).referenceCode, '😀a');
    await form.evaluate((el) => {
      const schema = JSON.parse(JSON.stringify(el.schema));
      schema.properties.rows.items.properties.referenceCode = {
        $ref: '#/definitions/plainText',
        maxLength: 2,
      };
      el.schema = schema;
    });
    await referenceCode.fill('abc');
    assert.equal(await referenceCode.inputValue(), '😀a');
    await form.evaluate((el) => (el.config = { ...el.config, restrict: false }));
    await referenceCode.fill('long');
    await referenceCode.press('Tab');
    assert.equal(
      await form.evaluate((el) =>
        el.latestErrors.some(
          ({ instancePath, keyword }) =>
            instancePath === '/rows/0/referenceCode' && keyword === 'maxLength',
        ),
      ),
      true,
    );

    await form.evaluate((el) => {
      el.readonly = true;
    });
    assert.equal(await plain.isEditable(), false);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testScalarCompositionCells(page, tag) {
  await checkCells(page, tag, false);
  await checkNumericStoredValue(page, tag, false);
  if (tag === 'jsonforms-vue-vuetify') {
    await checkCells(page, tag, true);
    await checkNumericStoredValue(page, tag, true);
    await checkVuetifyReadonlyChoices(page, tag, false);
    await checkVuetifyReadonlyChoices(page, tag, true);
  } else {
    await testReadonlyChoiceInspection(page, tag, false);
    await testReadonlyChoiceInspection(page, tag, true);
  }
}

async function checkNumericStoredValue(page, tag, agGrid) {
  const initial = [{ quantity: '5' }];
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'array',
      items: { type: 'object', properties: { quantity: { type: 'integer' } } },
    },
    data: initial,
    locale: 'en',
    translations: { en: { 'numeric.incompatibleValue': 'Original quantity' } },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
        cells: { quantity: { placeholder: 'Stored quantity' } },
      },
    },
  });
  const field = form.getByPlaceholder('Stored quantity', { exact: true });
  const hint = form.getByRole('button', { name: 'Original quantity', exact: true });
  const tooltip = page
    .locator('[role="tooltip"], [data-slot="tooltip-content"]')
    .filter({ hasText: /^"5"$/, visible: true })
    .first();
  try {
    await field.waitFor();
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(await form.evaluate((element) => element.latestData), initial);
    await form.evaluate((element) => (element.readonly = true));
    await hint.waitFor();
    assert.equal(await hint.evaluate((element) => element.tabIndex), 0);
    const description = await describedByText(field);
    assert.match(description, /Original quantity\s+"5"/);
    await page.keyboard.press('Tab');
    await hint.focus();
    await tooltip.waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData), initial);
    await form.evaluate((element) => (element.readonly = false));
    await field.fill('6');
    await field.press('Tab');
    await hint.waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((element) => element.latestData), [{ quantity: 6 }]);
    assert.equal(await field.getAttribute('aria-invalid'), 'false');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function checkVuetifyReadonlyChoices(page, tag, agGrid) {
  const initial = { rows: [{ status: 'draft', priority: 'normal' }] };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['draft', 'published'], readOnly: true },
              priority: {
                type: 'string',
                oneOf: [
                  { const: 'normal', title: 'Normal priority' },
                  { const: 'high', title: 'High priority' },
                ],
                readOnly: true,
              },
            },
          },
        },
      },
    },
    data: initial,
    config: { separateReadonlyFromDisabled: true },
    uischema: {
      type: 'Control',
      scope: '#/properties/rows',
      options: {
        ...(agGrid ? { variant: 'ag-grid' } : { table: true }),
        cells: {
          status: { clearable: true },
          priority: { autocomplete: true, clearable: true },
        },
      },
    },
  });
  const fields = form.locator('.v-select .v-field, .v-autocomplete .v-field');
  const choices = fields.locator('input[role="combobox"]');
  try {
    await choices.last().waitFor();
    assert.equal(await choices.count(), 2);
    await form.getByText('draft', { exact: true }).waitFor();
    await form.getByText('Normal priority', { exact: true }).waitFor();
    for (const field of await fields.all()) {
      const choice = field.locator('input[role="combobox"]');
      assert.equal(await choice.isEnabled(), true);
      assert.equal(await choice.isEditable(), false);
      await choice.focus();
      assert.ok(await choice.evaluate((input) => input.getRootNode().activeElement === input));
      await field.click({ timeout: 3000 });
      for (const key of ['ArrowDown', 'Enter', 'Backspace', 'x']) await choice.press(key);
      assert.equal(await choice.getAttribute('aria-expanded'), 'false');
    }
    assert.equal(await form.locator('[data-jsonforms-text-clear]').count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestData), initial);

    const priority = choices.last();
    await form.evaluate((el) => {
      const { options } = el.uischema;
      const cells = { ...options.cells, priority: { ...options.cells.priority, readonly: false } };
      el.uischema = { ...el.uischema, options: { ...options, cells } };
    });
    assert.equal(await priority.isEditable(), true);
    await priority.fill('High');
    await form.getByRole('option', { name: 'High priority' }).click({ timeout: 5000 });
    assert.equal(await form.evaluate((el) => el.latestData.rows[0].priority), 'high');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
