import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/combinators/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/combinators/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/combinators/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

async function assertOnlyTwoScalarInputs(form) {
  assert.equal(await form.locator('input').count(), 2);
  assert.equal(await form.getByRole('tab').count(), 0);
  assert.equal(await form.getByRole('combobox').count(), 0);
}

export async function testScalarComposition(page, tag) {
  await testNumericTypes(page, tag);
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
