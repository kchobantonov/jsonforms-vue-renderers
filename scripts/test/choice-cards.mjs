import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/uischema.json' with { type: 'json' };
import registry from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/uischemas.json' with { type: 'json' };
import combinators from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json' with { type: 'json' };
import combinatorData from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json' with { type: 'json' };
import { activateClear, waitForClearVisibility } from './clear-button.mjs';
import { mountTemplateForm } from './template-composition.mjs';

function category(label) {
  return uischema.elements[0].elements.find((element) => element.label === label);
}

function elements(label) {
  return category(label).elements;
}

export async function testChoiceCards(page, tag) {
  const layout = {
    type: 'VerticalLayout',
    elements: [
      ...elements('Choice cards'),
      ...elements('Card branch forms'),
      {
        type: 'Control',
        scope: '#/properties/objectDropdown',
        label: 'Structured cards',
        options: { format: 'cards' },
      },
    ],
  };
  const form = await mount(page, tag, layout);
  const radio = (name) => form.getByRole('radio', { name, exact: true }).first();
  const approve = radio('Approve');
  await approve.waitFor();
  assert.ok(await approve.isChecked());
  await form.getByText('Approved', { exact: true }).waitFor();
  assert.ok(await radio('Off (boolean false)').isChecked());
  assert.ok(await radio('Two — unavailable').isDisabled());
  assert.equal(await approve.evaluate((el) => getComputedStyle(el).opacity), '0');
  assert.equal(await radio('Medium').evaluate((el) => getComputedStyle(el).opacity), '1');
  assert.equal(await form.locator('.jsonforms-card img').count(), 2);

  await chooseCard(form, 'Decline');
  await valueIs(form, 'cardDecision', 'decline');
  assert.ok(await radio('Decline').isChecked());
  await form.getByText('Approved', { exact: true }).waitFor({ state: 'detached' });

  const off = radio('Off (boolean false)');
  await off.focus();
  await page.keyboard.press('ArrowRight');
  await valueIs(form, 'cardLevel', 1);
  assert.ok(await radio('One (number)').isChecked());
  const keyboardCard = radio('One (number)').locator('..');
  assert.equal(await keyboardCard.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid');
  await chooseCard(form, 'Off (boolean false)');
  await valueIs(form, 'cardLevel', false);
  assert.equal(await off.locator('..').evaluate((el) => getComputedStyle(el).outlineStyle), 'none');

  const structured = form.getByRole('radiogroup', { name: 'Structured cards' });
  assert.ok(await structured.getByRole('radio', { name: 'Postal mail', exact: true }).isChecked());
  await chooseCard(structured, 'Email');
  await valueIs(form, 'objectDropdown', schema.properties.objectDropdown.oneOf[0].const);

  const postal = 'Postal mail';
  const email = 'Email';
  await form.getByRole('textbox', { name: 'Email address', exact: true }).waitFor();
  await chooseCard(form.getByRole('radiogroup', { name: 'Contact method' }), postal);
  const dialog = form.getByRole('dialog', { name: 'Change selection?' });
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  assert.ok(await radio(email).isChecked());
  await chooseCard(form.getByRole('radiogroup', { name: 'Contact method' }), postal);
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await valueIs(form, 'cardContact', { kind: 'postal' });
  await form.getByRole('textbox', { name: 'Street', exact: true }).waitFor();
  assert.ok(await radio(postal).isChecked());

  await chooseCard(form.getByRole('radiogroup', { name: 'Contact method' }), email);
  await valueIs(form, 'cardContact', { kind: 'email' });
  assert.equal(await dialog.count(), 0);
  const address = form.getByRole('textbox', { name: 'Email address', exact: true });
  await address.fill('not-an-email');
  await address.press('Tab');
  await valueIs(form, 'cardContact', { kind: 'email', address: 'not-an-email' });
  assert.ok(await radio(email).isChecked());

  await form.evaluate((el) => {
    el.config = { jsonformsExtended: { security: { urlPolicy: { allowImageDataUrls: false } } } };
  });
  await form.locator('.jsonforms-card img').first().waitFor({ state: 'detached' });
  assert.ok(await radio('Decline').isChecked());
  await form.evaluate((el) => el.remove());

  const details = await mount(page, tag, {
    type: 'VerticalLayout',
    elements: elements('Card detail modes'),
  });
  await details.getByRole('textbox', { name: 'Email address', exact: true }).waitFor();
  await details.getByRole('textbox', { name: 'Registered email address', exact: true }).waitFor();
  await chooseCard(details, postal, 0);
  await details.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
  await valueIs(details, 'cardContact', { kind: 'postal' });
  assert.equal(await details.getByRole('textbox', { name: 'Street', exact: true }).count(), 2);
  await details.evaluate((el) => el.remove());

  const withoutPrompt = await mount(page, tag, {
    type: 'VerticalLayout',
    elements: elements('Branch switch without prompt'),
  });
  await chooseCard(withoutPrompt, postal);
  await valueIs(withoutPrompt, 'cardContact', { kind: 'postal' });
  assert.equal(await withoutPrompt.getByRole('dialog').count(), 0);
  await withoutPrompt.evaluate((el) => el.remove());

  await testValueCardClearing(page, tag);
  await testBranchCardClearing(page, tag);
}

const clearLabel = 'Изчисти избора';
const clearTranslations = { bg: { 'control.clearValue': clearLabel } };

const valueCardControl = {
  type: 'Control',
  scope: '#/properties/cardLevel',
  options: { format: 'cards' },
};

function mountValueCards(page, tag) {
  return mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { cardLevel: schema.properties.cardLevel },
      required: ['cardLevel'],
    },
    uischema: valueCardControl,
    data: { cardLevel: false },
    locale: 'bg',
    translations: clearTranslations,
  });
}

export async function testChoiceCardsTouch(page, tag) {
  const form = await mountValueCards(page, tag);
  const radio = form.getByRole('radio', { name: 'Off', exact: true });
  const clear = form.getByRole('button', { name: clearLabel });
  try {
    assert.ok(await radio.isChecked());
    await form.locator('.jsonforms-card-hitarea').first().tap();
    await clear.tap();
    await clear.waitFor({ state: 'detached' });
    assert.equal(await radio.isChecked(), false);
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testValueCardClearing(page, tag) {
  const form = await mountValueCards(page, tag);
  const radio = form.getByRole('radio', { name: 'Off', exact: true });
  const clear = form
    .locator('button.jsonforms-card-clear')
    .and(form.getByRole('button', { name: clearLabel }));
  const focused = page.locator(':focus');
  try {
    assert.ok(await radio.isChecked());
    assert.equal(await form.getByRole('radiogroup').getAttribute('aria-required'), 'true');
    await page.mouse.move(0, 0);
    await waitForClearVisibility(page, clear, false);
    await form.locator('.jsonforms-card-hitarea').first().hover();
    await waitForClearVisibility(page, clear, true);
    await page.mouse.move(0, 0);
    await radio.focus();
    await waitForClearVisibility(page, clear, true);
    await activateClear(page, clear);
    await clear.waitFor({ state: 'detached' });
    await radio.and(focused).waitFor();
    assert.equal(await form.getByRole('radio', { checked: true }).count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestData), {});
    assert.ok(
      await form.evaluate((el) =>
        el.latestErrors?.some(
          ({ keyword, params }) => keyword === 'required' && params.missingProperty === 'cardLevel',
        ),
      ),
    );

    await radio.press('ArrowRight');
    assert.equal(await form.evaluate((el) => el.latestData.cardLevel), 1);
    await clear.waitFor();
    await form.evaluate((el) => {
      el.readonly = true;
    });
    await clear.waitFor({ state: 'detached' });
    assert.ok(await radio.isDisabled());
    await form.evaluate((el, control) => {
      el.readonly = false;
      el.uischema = { ...control, options: { ...control.options, clearable: false } };
    }, valueCardControl);
    await radio.focus();
    assert.equal(await clear.count(), 0);
    assert.equal(await form.evaluate((el) => el.latestData.cardLevel), 1);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testBranchCardClearing(page, tag) {
  const labels = combinators.properties.contact.oneOf.map(({ title }) => title);
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { contact: combinators.properties.contact } },
    uischema: { type: 'Control', scope: '#/properties/contact', options: { format: 'cards' } },
    data: { contact: combinatorData.contact },
    locale: 'bg',
    translations: clearTranslations,
  });
  const first = form.getByRole('radio', { name: labels[0], exact: true });
  const second = form.getByRole('radio', { name: labels[1], exact: true });
  const email = form.getByRole('textbox', { name: 'Email address', exact: true });
  const name = form.getByRole('textbox', { name: 'Contact name', exact: true });
  const clear = form
    .locator('button.jsonforms-card-clear')
    .and(form.getByRole('button', { name: clearLabel }));
  const dialog = form.getByRole('dialog', { name: 'Change selection?' });
  const focused = page.locator(':focus');
  try {
    await email.waitFor();
    assert.ok(await first.isChecked());
    assert.equal(await name.inputValue(), combinatorData.contact.name);
    await email.fill('card-edited@example.com');
    await first.focus();
    await activateClear(page, clear);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await first.and(focused).waitFor();
    assert.ok(await first.isChecked());
    assert.equal(await email.inputValue(), 'card-edited@example.com');

    await activateClear(page, clear, 'Space');
    await dialog.getByRole('button', { name: 'Confirm' }).click();
    await first.and(focused).waitFor();
    await email.waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      contact: { name: combinatorData.contact.name },
    });
    assert.equal(await form.getByRole('radio', { checked: true }).count(), 0);
    assert.equal(await clear.count(), 0);

    await name.fill('Independently edited');
    await name.press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      contact: { name: 'Independently edited' },
    });
    assert.equal(await form.getByRole('radio', { checked: true }).count(), 0);

    const replacement = { name: 'External', kind: 'phone', phone: '555-1234' };
    await form.evaluate((el, contact) => {
      el.data = { contact };
    }, replacement);
    await form.getByRole('textbox', { name: 'Phone number', exact: true }).waitFor();
    assert.ok(await second.isChecked());
    await second.focus();
    await activateClear(page, clear);
    await dialog.waitFor();
    await form.evaluate((el) => {
      el.readonly = true;
    });
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await clear.count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestData), { contact: replacement });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function mount(page, tag, layout) {
  await page.evaluate(
    ({ tag, schema, layout, config, data, translations, registry }) => {
      const form = document.createElement(tag);
      form.schema = schema;
      form.uischema = layout;
      form.config = config;
      form.data = data;
      form.translations = translations;
      form.uischemas = registry.map(({ match, uischema }) => ({
        uischema,
        tester: (branch, path) =>
          path === match.schemaPath &&
          match.schemaPointer
            .slice(1)
            .split('/')
            .reduce((value, part) => value?.[part], branch) === match.equals
            ? match.rank
            : -1,
      }));
      form.addEventListener('change', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        form.cardData = event.data;
      });
      document.body.append(form);
    },
    { tag, schema, layout, config, data, translations, registry },
  );
  return page.locator(tag).last();
}

async function chooseCard(form, label, index = 0) {
  await form
    .locator('.jsonforms-card')
    .filter({ has: form.page().getByRole('radio', { name: label, exact: true }) })
    .nth(index)
    .locator('.jsonforms-card-hitarea')
    .click();
}

async function valueIs(form, field, expected) {
  await form
    .page()
    .waitForFunction(
      ([el, field, expected]) => JSON.stringify(el.cardData?.[field]) === JSON.stringify(expected),
      [await form.elementHandle(), field, expected],
      { timeout: 8000 },
    );
}
