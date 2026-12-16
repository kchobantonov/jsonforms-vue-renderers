import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/combinators/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/combinators/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/combinators/uischema.json' with { type: 'json' };
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

async function assertOnlyTwoScalarInputs(form) {
  assert.equal(await form.locator('input').count(), 2);
  assert.equal(await form.getByRole('tab').count(), 0);
  assert.equal(await form.getByRole('combobox').count(), 0);
}

export async function testScalarComposition(page, tag) {
  await testNumericTypes(page, tag);
  await testReferencedScalarConjunct(page, tag);
  await testScalarAlongsideReference(page, tag);
  await testCompositionSummaryMessages(page, tag);
  if (tag.endsWith('vuetify')) await testVuetifyNumericClear(page, tag);
  await testConjunctiveReadonly(page, tag);
  const controls = uischema.elements[1].elements[3].elements.filter(({ scope }) => scope);
  await page.evaluate(
    ({ tag, config, data, schema, translations, controls }) => {
      const form = Object.assign(document.createElement(tag), {
        config: { ...config, restrict: true },
        data,
        schema,
        translations,
        locale: 'bg',
        uischema: { type: 'VerticalLayout', elements: controls },
      });
      form.addEventListener('change', ({ detail }) => {
        form.latest = Array.isArray(detail) ? detail[0] : detail;
      });
      document.body.append(form);
    },
    { tag, config, data, schema, translations, controls },
  );
  const form = page.locator(tag).last();
  const input = (field) => form.locator(`input[id*="/properties/${field}"][id$="-input"]`);
  const messages = translations.bg;
  async function enter(field, value) {
    const editor = input(field);
    await editor.fill(String(value));
    await editor.press('Tab');
    await page.waitForFunction(
      ({ tag, field, value }) =>
        [...document.querySelectorAll(tag)].at(-1).latest?.data[field] === value,
      { tag, field, value },
    );
    assert.equal(await editor.inputValue(), String(value));
  }
  try {
    await input('attendees').waitFor();
    await input('seatsPerTable').waitFor();
    await assertOnlyTwoScalarInputs(form);
    await enter('attendees', 10);
    await enter('attendees', 55);
    await enter('attendees', 30);
    await form.getByText(messages['error.anyOf'], { exact: true }).waitFor();
    const current = await form.evaluate((element) => element.latest);
    assert.deepEqual(
      current.errors
        .filter(({ instancePath }) => instancePath === '/attendees')
        .map(({ keyword }) => keyword),
      ['maximum', 'minimum', 'anyOf'],
    );
    assert.equal(await form.getByText(/(?:не по-голям|не по-малък)/i).count(), 0);

    await enter('seatsPerTable', 10);
    await enter('seatsPerTable', 15);
    await form.getByText(messages['error.oneOf'], { exact: true }).waitFor();
    assert.equal(await form.getByRole('dialog').count(), 0);
    await form.evaluate((element) => {
      element.validationMode = 'ValidateAndHide';
    });
    await form.getByText(messages['error.anyOf'], { exact: true }).waitFor({ state: 'hidden' });
    await form.getByText(messages['error.oneOf'], { exact: true }).waitFor({ state: 'hidden' });
    await form.evaluate((element) => {
      element.validationMode = 'ValidateAndShow';
    });
    await form.getByText(messages['error.oneOf'], { exact: true }).waitFor();
    await enter('attendees', 8);
    await enter('seatsPerTable', 6);
    await form.getByText(messages['error.anyOf'], { exact: true }).waitFor({ state: 'hidden' });
    await form.getByText(messages['error.oneOf'], { exact: true }).waitFor({ state: 'hidden' });
    assert.equal(await form.evaluate((element) => element.latest.errors.length), 0);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testCompositionSummaryMessages(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        quantity: {
          type: 'integer',
          oneOf: [
            { minimum: 5, maximum: 10 },
            { minimum: 8, maximum: 12 },
          ],
          errorMessage: { oneOf: 'Choose a matching quantity.' },
        },
        band: { type: 'integer', anyOf: [{ maximum: 3 }, { minimum: 7 }] },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/quantity', i18n: 'quantity' },
        { type: 'Control', scope: '#/properties/band' },
      ],
    },
    data: { quantity: 9, band: 5 },
    locale: 'bg',
    translations: {
      bg: {
        'composition.multipleMatches': 'More than one choice.',
        'composition.noMatch': 'No matching choice.',
      },
    },
  });
  const message = (text) => form.getByText(text, { exact: true });
  try {
    await message('More than one choice.').waitFor({ timeout: 3000 });
    await message('No matching choice.').waitFor();
    const quantity = form.getByLabel('Quantity', { exact: true });
    await quantity.fill('2');
    await quantity.press('Tab');
    await message('More than one choice.').waitFor({ state: 'hidden' });
    await message('No matching choice.').nth(1).waitFor();
    await form.evaluate((el) => {
      el.translations = {
        bg: {
          ...el.translations.bg,
          'quantity.error.oneOf': 'Field override.',
          'error.oneOf': 'Global override.',
        },
      };
    });
    await message('Field override.').waitFor();
    await form.evaluate((el) => {
      el.translations = { bg: { ...el.translations.bg, 'quantity.error.custom': '' } };
    });
    await message('Field override.').waitFor({ state: 'hidden' });
    assert.equal(await message('Global override.').count(), 0);
    assert.ok(
      await form.evaluate((el) => el.latestErrors.some(({ keyword }) => keyword === 'oneOf')),
    );

    await form.evaluate((el) => (el.translations = {}));
    await message('Choose a matching quantity.').waitFor();
    await message('трябва да съответства на схема в "anyOf"').waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData), { quantity: 2, band: 5 });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testVuetifyNumericClear(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { count: { type: 'integer' } } },
    uischema: { type: 'Control', scope: '#/properties/count' },
    data: { count: 0 },
    config: { separateReadonlyFromDisabled: true },
  });
  const input = form.getByRole('textbox', { name: 'Count', exact: true });
  const clear = form.locator('.v-field__clearable').getByRole('button', { name: 'Clear value' });
  try {
    await clear.waitFor();
    await waitForClearVisibility(page, clear, false);
    await input.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    await input.and(page.locator(':focus')).waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});
    await clear.waitFor({ state: 'detached' });

    await input.fill('-');
    await form.getByText('Enter a complete number.', { exact: true }).waitFor();
    await activateClear(page, clear);
    assert.equal(await input.inputValue(), '');
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});
    await clear.waitFor({ state: 'detached' });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testConjunctiveReadonly(page, tag) {
  const ui = {
    type: 'Control',
    scope: '#/properties/value',
    label: 'Outer value',
    options: { showUnfocusedDescription: true },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        value: {
          allOf: [
            { type: 'string', title: 'Branch label', readOnly: true },
            { description: 'Description from the conjunction.' },
          ],
        },
      },
    },
    uischema: ui,
    data: { value: 'protected' },
    config: { separateReadonlyFromDisabled: true },
  });
  try {
    const input = form.getByRole('textbox', { name: 'Outer value' });
    await input.waitFor();
    assert.equal(await input.isEnabled(), true);
    assert.equal(await input.isEditable(), false);
    await form.getByText('Description from the conjunction.', { exact: true }).waitFor();

    await form.evaluate((el) => {
      el.config = { ...el.config, readOnly: false };
    });
    assert.equal(await input.isEditable(), true);

    await form.evaluate((el, control) => {
      el.config = { separateReadonlyFromDisabled: true, readonly: true };
      el.uischema = {
        ...control,
        rule: { effect: 'WRITABLE', condition: { scope: '#', schema: {} } },
      };
    }, ui);
    assert.equal(await input.isEditable(), true);
    await input.fill('allowed by rule');
    await input.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), { value: 'allowed by rule' });

    await form.evaluate((el) => {
      el.readonly = true;
    });
    assert.equal(await input.isEditable(), false);
    assert.equal(await input.inputValue(), 'allowed by rule');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testReferencedScalarConjunct(page, tag) {
  // Multiples of both 2 and 3 are six positions apart.
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $defs: { lower: { type: 'integer', minimum: 0, multipleOf: 2 } },
      type: 'object',
      properties: {
        quantity: {
          type: 'integer',
          default: 6,
          allOf: [{ $ref: '#/$defs/lower', maximum: 19, multipleOf: 3 }],
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/quantity', options: { slider: true } },
    data: { quantity: 6 },
  });
  try {
    const slider = form.getByRole('slider', { name: 'Quantity' });
    await slider.waitFor({ timeout: 5000 });
    assert.equal(await slider.getAttribute('aria-valuemax'), '18');
    await slider.press('ArrowRight');
    assert.equal(await form.evaluate((el) => el.latestData.quantity), 12);
    await slider.press('End');
    assert.equal(await form.evaluate((el) => el.latestData.quantity), 18);
    assert.equal(await form.evaluate((el) => el.latestErrors.length), 0);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testScalarAlongsideReference(page, tag) {
  for (const [scoped, grouped] of [
    [false, true],
    [true, true],
    [false, false],
    [true, false],
  ]) {
    const bounds = { maximum: 19, multipleOf: 3 };
    const reference = { $ref: '#/$defs/quantity', ...(grouped ? { allOf: [bounds] } : bounds) };
    const form = await mountTemplateForm(page, tag, {
      schema: {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $defs: {
          quantity: { title: 'Quantity', type: 'integer', default: 6, minimum: 0, multipleOf: 2 },
        },
        ...(scoped ? { type: 'object', properties: { quantity: reference } } : reference),
      },
      uischema: {
        type: 'Control',
        scope: scoped ? '#/properties/quantity' : '#',
        options: { slider: true },
      },
      data: scoped ? { quantity: 6 } : 6,
    });
    const slider = form.getByRole('slider', { name: 'Quantity' });
    try {
      await slider.waitFor({ timeout: 5000 });
      assert.equal(await slider.getAttribute('aria-valuemax'), '18');
      await slider.press('ArrowRight');
      const next = await form.evaluate((el) => el.latestData);
      assert.deepEqual(next, scoped ? { quantity: 12 } : 12);
      await form.evaluate((el) => {
        el.ajv = {
          opts: { schemaId: '$id', ignoreKeywordsWithRef: true },
          getSchema() {},
          compile: () => () => true,
        };
      });
      await slider.waitFor({ state: 'hidden', timeout: 5000 });
      await form.locator('input').waitFor({ timeout: 5000 });
      assert.deepEqual(await form.evaluate((el) => el.latestData), next);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testNumericTypes(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        count: {
          title: 'Whole count',
          allOf: [
            { type: 'number', minimum: 0 },
            { type: 'integer', maximum: 9 },
          ],
        },
        amount: {
          title: 'Decimal amount',
          oneOf: [
            { type: 'number', minimum: 0 },
            { type: 'integer', minimum: 0 },
          ],
        },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: ['count', 'amount'].map((key) => ({
        type: 'Control',
        scope: '#/properties/' + key,
      })),
    },
    data: { count: 4, amount: 2.5 },
  });
  const host = await form.elementHandle();
  try {
    const count = form.getByLabel('Whole count', { exact: true });
    const amount = form.getByLabel('Decimal amount', { exact: true });
    await count.waitFor();
    await amount.waitFor();
    await assertOnlyTwoScalarInputs(form);

    await amount.fill('3');
    await amount.press('Tab');
    await page.waitForFunction(
      (el) => el.latestErrors?.some(({ keyword }) => keyword === 'oneOf'),
      host,
    );
    await amount.fill('3.5');
    await amount.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), { count: 4, amount: 3.5 });
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    await count.fill('4.5');
    await count.press('Tab');
    assert.equal(await count.inputValue(), '4.5');
    assert.equal(await form.evaluate((el) => el.latestData.count), 4);
    await count.fill('5');
    await count.press('Tab');
    assert.equal(await form.evaluate((el) => el.latestData.count), 5);
  } finally {
    await form.evaluate((el) => el.remove());
    await host.dispose();
  }
}
