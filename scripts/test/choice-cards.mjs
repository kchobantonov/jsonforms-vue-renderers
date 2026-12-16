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
  await testScopedCardImage(page, tag);
  await testCardLabelInterpolation(page, tag);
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
  await testBranchCardHostReplacement(page, tag);
  await testChoiceReplacementDuringFlush(page, tag);
}

async function testScopedCardImage(page, tag) {
  const badge =
    'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%221%22%20height=%221%22/%3E';
  const withBadge = { badge };
  const withoutBadge = { badge: '' };
  const card = { type: 'ImageView', scope: '#/properties/badge', alt: '' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        plan: {
          type: 'object',
          properties: { badge: { type: 'string' } },
          enum: [withBadge, withoutBadge],
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/plan',
      label: 'Plan',
      options: {
        format: 'cards',
        choices: [
          { value: withBadge, label: 'With badge', content: card },
          { value: withoutBadge, label: 'Without badge', content: card },
        ],
      },
    },
    data: { plan: withBadge },
  });
  const images = form.locator('.jsonforms-card img');
  const selected = form.getByRole('radio', { name: 'With badge', exact: true });
  const setImagePolicy = (allowed) =>
    form.evaluate((el, allowImageDataUrls) => {
      el.config = { jsonformsExtended: { security: { urlPolicy: { allowImageDataUrls } } } };
    }, allowed);
  try {
    await selected.waitFor();
    assert.equal(await images.count(), 0);
    assert.ok(await selected.isChecked());
    await setImagePolicy(true);
    await images.first().waitFor({ timeout: 5000 });
    assert.equal(await images.first().getAttribute('src'), badge);
    await selected.focus();
    await setImagePolicy(false);
    await images.first().waitFor({ state: 'detached', timeout: 5000 });
    assert.ok(await selected.isChecked());
    assert.ok(await selected.evaluate((el) => el.getRootNode().activeElement === el));
    assert.deepEqual(await form.evaluate((el) => el.latestData.plan), withBadge);
    await setImagePolicy(true);
    await images.first().waitFor({ timeout: 5000 });
    await chooseCard(form, 'Without badge');
    await images.first().waitFor({ state: 'detached', timeout: 5000 });
    assert.deepEqual(await form.evaluate((el) => el.latestData.plan), withoutBadge);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testCardLabelInterpolation(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { owner: { type: 'string' }, plan: { type: 'string', enum: ['basic', 'plus'] } },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/plan',
      label: 'Plan',
      options: {
        format: 'cards',
        choices: [
          {
            value: 'basic',
            label: 'Basic',
            content: {
              type: 'Label',
              text: '**Owner:** {owner} [Read details](/details)',
              i18n: 'plan.owner',
              options: {
                markup: 'markdown',
                interpolate: true,
                textParams: { owner: '{data.owner}' },
              },
            },
          },
          {
            value: 'plus',
            label: 'Plus',
            content: {
              type: 'Label',
              text: 'Legacy: {{ data.owner }}',
              options: { template: true },
            },
          },
        ],
      },
    },
    config: { jsonformsExtended: { dynamicValues: { enabled: true } } },
    translations: { de: { 'plan.owner.text': '**Name:** {owner} [Read details](/details)' } },
    data: { owner: 'Ada', plan: 'basic' },
  });
  const selected = form.getByRole('radio', { name: 'Basic', exact: true });
  const content = form.locator('.jsonforms-card-markup');
  try {
    await content.getByText('Owner:', { exact: true }).waitFor({ timeout: 5000 });
    await content.getByText(/Ada/).waitFor({ timeout: 5000 });
    await content.getByText(/Read details/).waitFor();
    assert.equal(await content.locator('a').count(), 0);
    await form.getByText('Legacy: {{ data.owner }}', { exact: true }).waitFor();
    await form.getByRole('radio', { name: 'Plus', exact: true }).waitFor();
    await selected.focus();
    await form.evaluate((el) => {
      el.locale = 'de';
      el.data = { ...el.latestData, owner: 'Grace' };
    });
    await content.getByText('Name:', { exact: true }).waitFor({ timeout: 5000 });
    await content.getByText(/Grace/).waitFor({ timeout: 5000 });
    assert.ok(await selected.isChecked());
    assert.ok(await selected.evaluate((el) => el.getRootNode().activeElement === el));
    await form.evaluate((el) => (el.config = {}));
    await content.getByText(/Grace/).waitFor({ state: 'hidden', timeout: 5000 });
    assert.equal(await form.evaluate((el) => el.latestData.plan), 'basic');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testBranchCardHostReplacement(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { contact: combinators.properties.contact } },
    uischema: {
      type: 'Control',
      scope: '#/properties/contact',
      options: { format: 'cards' },
    },
    data: { contact: { name: 'Shared' } },
  });
  const [firstTitle, secondTitle] = combinators.properties.contact.oneOf.map(({ title }) => title);
  const first = form.getByRole('radio', { name: firstTitle, exact: true });
  const second = form.getByRole('radio', { name: secondTitle, exact: true });
  const email = form.getByRole('textbox', { name: 'Email address', exact: true });
  const checked = form.getByRole('radio', { checked: true });
  const confirmation = form.getByRole('dialog', { name: 'Change selection?' });
  async function resetContact(name) {
    await form.evaluate((el, name) => (el.data = { contact: { name } }), name);
    await page.waitForFunction(
      ([tag, name]) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.contact?.name === name,
      [tag, name],
    );
    assert.equal(await checked.count(), 0);
    assert.equal(await email.count(), 0);
  }
  try {
    await chooseCard(form, firstTitle);
    await email.or(confirmation).waitFor();
    assert.equal(await confirmation.count(), 0, 'Choosing a branch preserves all enclosing data');
    assert.ok(await first.isChecked());
    await resetContact('Reset active choice');

    await chooseCard(form, firstTitle);
    await email.waitFor();
    await form.evaluate((el) => (el.data = { contact: { kind: 'phone', phone: '555-1234' } }));
    await form.getByRole('textbox', { name: 'Phone number', exact: true }).waitFor();
    assert.ok(await second.isChecked());
    await resetContact('Reset after switch');
  } finally {
    await form.evaluate((el) => el.remove());
  }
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

async function testChoiceReplacementDuringFlush(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { note: { type: 'string' }, cardLevel: schema.properties.cardLevel },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [{ type: 'Control', scope: '#/properties/note' }, valueCardControl],
    },
    data: { note: 'Initial', cardLevel: false },
  });
  const note = form.getByRole('textbox', { name: 'Note', exact: true });
  const one = form.getByRole('radio', { name: 'One', exact: true });
  const two = form.getByRole('radio', { name: 'Two', exact: true });
  try {
    await note.waitFor();
    const input = await note.elementHandle();
    try {
      await one.evaluate((radio, editor) => {
        const form = radio.getRootNode().host;
        form.addEventListener(
          'change',
          () => {
            form.data = { note: 'Host replacement', cardLevel: 2 };
          },
          { once: true },
        );
        editor.focus();
        editor.value = 'Pending draft';
        editor.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        radio.click();
      }, input);
    } finally {
      await input.dispose();
    }
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.note === 'Host replacement',
      tag,
    );
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.ok(await two.isChecked());
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      note: 'Host replacement',
      cardLevel: 2,
    });

    await chooseCard(form, 'One');
    assert.ok(await one.isChecked());
  } finally {
    await form.evaluate((el) => el.remove());
  }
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
      ([el, field, expected]) =>
        JSON.stringify((el.cardData ?? el.latestData)?.[field]) === JSON.stringify(expected),
      [await form.elementHandle(), field, expected],
      { timeout: 8000 },
    );
}

export async function testSoleChoiceCardBranch(page, tag) {
  const contact = (title) => ({
    type: 'object',
    title,
    description: 'Enter your contact details.',
    properties: { reference: { type: 'string', title: 'Reference' } },
    oneOf: [{ $ref: '#/definitions/address' }],
  });
  const control = (name, detail) => ({
    type: 'Control',
    scope: `#/properties/${name}`,
    options: { format: 'cards', choices: [{ branch: 0, detail }] },
  });
  const initial = { generated: { reference: 'Keep' }, registered: { address: 'x' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        address: {
          type: 'object',
          properties: { address: { type: 'string', minLength: 5, title: 'Address' } },
          required: ['address'],
        },
      },
      properties: {
        generated: contact('Generated contact'),
        registered: contact('Registered contact'),
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [control('generated', 'GENERATE'), control('registered', 'REGISTERED')],
    },
    uischemas: [
      {
        tester: '(schema) => schema.properties?.address ? 10 : -1',
        uischema: { type: 'Control', scope: '#/properties/address', label: 'Registry address' },
      },
    ],
    translations: { en: { 'error.minLength': 'Enter at least {limit} characters.' } },
    data: initial,
  });
  const generated = form.getByRole('group', { name: 'Generated contact', exact: true });
  const registered = form.getByRole('group', { name: 'Registered contact', exact: true });
  const address = generated.getByRole('textbox', { name: 'Address', exact: true });
  await address.waitFor();
  assert.equal(await generated.getByRole('textbox', { name: 'Reference' }).inputValue(), 'Keep');
  await generated.getByText('Enter your contact details.', { exact: true }).waitFor();
  await registered.getByRole('textbox', { name: 'Registry address', exact: true }).waitFor();
  assert.ok(
    (await registered.getByText('Enter at least 5 characters.', { exact: true }).count()) > 0,
  );
  assert.equal(await form.getByRole('radio').count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.latestData), initial);
  await address.fill('abcde');
  await address.press('Tab');
  assert.deepEqual(await form.evaluate((el) => el.latestData), {
    ...initial,
    generated: { reference: 'Keep', address: 'abcde' },
  });
  await form.evaluate((el) => el.remove());
}

export async function testEnclosingChoiceDiscriminator(page, tag) {
  const branch = (title, kind) => ({
    type: 'object',
    title,
    properties: { kind: { const: kind } },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        contact: {
          type: 'object',
          properties: { kind: { type: 'string' }, name: { type: 'string' } },
          oneOf: [branch('Email', 'email'), branch('Postal', 'postal')],
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/contact',
      options: { format: 'cards', confirmation: { branchChange: 'complex' } },
    },
    data: { contact: { kind: 'email', name: 'Keep' } },
  });
  const group = form.getByRole('radiogroup');
  const prompt = form.getByRole('dialog', { name: 'Change selection?' });
  await chooseCard(group, 'Postal');
  await valueIs(form, 'contact', { kind: 'postal', name: 'Keep' });
  assert.equal(await prompt.count(), 0);
  await form.evaluate((el) => {
    el.data = { contact: { kind: 'invalid', name: 'Keep' } };
  });
  await chooseCard(group, 'Email');
  await prompt.getByRole('button', { name: 'Cancel', exact: true }).click();
  await valueIs(form, 'contact', { kind: 'invalid', name: 'Keep' });
  await chooseCard(group, 'Email');
  await prompt.getByRole('button', { name: 'Confirm', exact: true }).click();
  await valueIs(form, 'contact', { kind: 'email', name: 'Keep' });

  await form.evaluate((el) => {
    el.uischema = {
      ...el.uischema,
      options: { format: 'cards', confirmation: { branchChange: 'always' } },
    };
  });
  await chooseCard(group, 'Postal');
  await prompt.getByRole('button', { name: 'Confirm', exact: true }).click();
  await valueIs(form, 'contact', { kind: 'postal', name: 'Keep' });
  await group.getByRole('radio', { name: 'Postal', exact: true }).focus();
  await activateClear(page, form.getByRole('button', { name: 'Clear value', exact: true }));
  await prompt.getByRole('button', { name: 'Confirm', exact: true }).click();
  await valueIs(form, 'contact', { name: 'Keep' });
  assert.equal(await group.getByRole('radio', { checked: true }).count(), 0);

  await form.evaluate((el) => {
    el.uischema = { ...el.uischema, options: { format: 'tabs' } };
    el.data = { contact: { kind: 'email', name: 'Keep' } };
  });
  await form.getByRole('tab', { name: 'Postal', exact: true }).click();
  await prompt.getByRole('button', { name: 'Confirm', exact: true }).click();
  await valueIs(form, 'contact', { kind: 'postal', name: 'Keep' });
  await form.evaluate((el) => el.remove());
}
