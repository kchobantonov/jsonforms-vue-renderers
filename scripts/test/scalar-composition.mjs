import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/combinators/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/combinators/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/combinators/uischema.json' with { type: 'json' };

export async function testScalarComposition(page, tag) {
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
    assert.equal(await form.locator('input').count(), 2);
    assert.equal(await form.getByRole('tab').count(), 0);
    assert.equal(await form.getByRole('combobox').count(), 0);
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
