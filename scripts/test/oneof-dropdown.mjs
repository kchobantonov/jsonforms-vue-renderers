import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/combinators/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/combinators/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/combinators/uischema.json' with { type: 'json' };
import removal from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/schema.json' with { type: 'json' };

import { oneOfTriggers, selectOneOf, waitForOneOfLabel } from './oneof-select.mjs';

const contactControl = uischema.elements[1].elements[0].elements[1];
const messages = translations.bg;
const clearLabel = 'Изчистване на стойността';

async function mount(
  page,
  tag,
  contact = schema.properties.contact,
  contactData = data.contact,
  options,
) {
  await page.evaluate(
    ({ tag, contact, contactData, contactControl, config, translations }) => {
      const form = Object.assign(document.createElement(tag), {
        schema: { type: 'object', properties: { contact } },
        uischema: contactControl,
        data: { contact: contactData },
        config,
        locale: 'bg',
        translations,
      });
      form.addEventListener('change', ({ detail }) => {
        form.latest = (Array.isArray(detail) ? detail[0] : detail).data;
      });
      document.body.append(form);
    },
    {
      tag,
      contact,
      contactData,
      contactControl: options ? { ...contactControl, options } : contactControl,
      config,
      translations: { ...translations, bg: { ...messages, 'control.clearValue': clearLabel } },
    },
  );
  return page.locator(tag).last();
}

export async function testOneOfDropdown(page, tag) {
  await testEmptyBranchDraft(page, tag);
  await testTabbedSelection(page, tag);
  const form = await mount(page, tag);
  const selector = oneOfTriggers(form);
  const email = form.getByRole('textbox', { name: /^(Email address|Имейл адрес)$/ });
  const phone = form.getByRole('textbox', { name: /^(Phone number|Телефонен номер)$/ });
  const name = form.getByRole('textbox', { name: /^(Contact name|Име за контакт)$/ });
  const confirm = form.getByRole('dialog', { name: messages['confirm.branchChange.title'] });
  const no = confirm.getByRole('button', { name: messages['confirm.decline'] });
  const yes = confirm.getByRole('button', { name: messages['confirm.accept'] });
  const focused = (locator) => locator.and(page.locator(':focus'));
  const value = () => form.evaluate((element) => element.latest.contact);
  const field = form.locator('[data-oneof-field]');
  const clear = field.getByRole('button', { name: clearLabel, exact: true });
  try {
    await waitForOneOfLabel(field, messages['Email contact']);
    assert.equal(await name.inputValue(), data.contact.name);
    assert.equal(await email.inputValue(), data.contact.email);
    assert.deepEqual(await value(), data.contact);

    await email.fill('updated@example.com');
    await selectOneOf(page, selector, messages['Phone contact']);
    await no.click();
    await focused(selector).waitFor();
    await waitForOneOfLabel(field, messages['Email contact']);
    assert.equal(await email.inputValue(), 'updated@example.com');
    assert.equal((await value()).email, 'updated@example.com');
    await selectOneOf(page, selector, messages['Phone contact']);
    await yes.click();
    await email.waitFor({ state: 'hidden' });
    await phone.waitFor();
    await waitForOneOfLabel(field, messages['Phone contact']);
    assert.deepEqual(await value(), { name: data.contact.name, kind: 'phone', phone: '' });

    await phone.fill('555-1234');
    await selector.press('Tab');
    await focused(clear).press('Enter');
    await no.click();
    await waitForOneOfLabel(field, messages['Phone contact']);
    assert.equal(await phone.inputValue(), '555-1234');
    await selector.press('Tab');
    await focused(clear).press('Space');
    await yes.click();
    await focused(selector).waitFor();
    await phone.waitFor({ state: 'hidden' });
    assert.deepEqual(await value(), { name: data.contact.name });
    assert.equal(await clear.count(), 0);

    await name.fill('Independent contact name');
    await name.press('Tab');
    assert.deepEqual(await value(), { name: 'Independent contact name' });

    const replacement = { name: 'Host replacement', kind: 'email', email: 'host@example.com' };
    await form.evaluate((element, contact) => {
      element.data = { contact };
    }, replacement);
    await email.waitFor();
    await waitForOneOfLabel(field, messages['Email contact']);
    assert.equal(await email.inputValue(), replacement.email);
    await selectOneOf(page, selector, messages['Phone contact']);
    await confirm.waitFor();
    await form.evaluate((element) => {
      element.readonly = true;
    });
    await confirm.waitFor({ state: 'hidden' });
    assert.ok(await selector.isDisabled());
    assert.equal(await clear.count(), 0);
    assert.deepEqual(await value(), replacement);
  } finally {
    await form.evaluate((element) => element.remove());
  }

  const noCommonFields = await mount(page, tag, removal.properties.contact, {
    email: 'first@example.com',
  });
  try {
    await oneOfTriggers(noCommonFields).press('Tab');
    await focused(noCommonFields.getByRole('button', { name: clearLabel })).press('Enter');
    await noCommonFields.getByRole('button', { name: messages['confirm.accept'] }).click();
    assert.deepEqual(await noCommonFields.evaluate((element) => element.latest), {});
    assert.equal(await noCommonFields.getByRole('button', { name: clearLabel }).count(), 0);
  } finally {
    await noCommonFields.evaluate((element) => element.remove());
  }

  const immediate = await mount(page, tag);
  try {
    await immediate.evaluate((element) => {
      element.uischema = {
        ...element.uischema,
        options: { confirmation: { branchChange: 'never' } },
      };
    });
    const choice = oneOfTriggers(immediate);
    await selectOneOf(page, choice, messages['Phone contact']);
    await immediate.getByRole('textbox', { name: /^(Phone number|Телефонен номер)$/ }).waitFor();
    assert.equal(await immediate.getByRole('dialog').count(), 0);
    await immediate.evaluate((element) => {
      element.uischema = { ...element.uischema, options: { clearable: false } };
    });
    const immediateField = immediate.locator('[data-oneof-field]');
    const toggle = immediateField.getByRole('button', { name: clearLabel });
    await toggle.waitFor({ state: 'hidden' });
    await waitForOneOfLabel(immediateField, messages['Phone contact']);
  } finally {
    await immediate.evaluate((element) => element.remove());
  }

  const contact = schema.properties.contact;
  const soleBranch = await mount(page, tag, { ...contact, oneOf: contact.oneOf.slice(0, 1) });
  try {
    await soleBranch.getByRole('textbox', { name: /^(Email address|Имейл адрес)$/ }).waitFor();
    assert.equal(await oneOfTriggers(soleBranch).count(), 0);
    assert.deepEqual(await soleBranch.evaluate((element) => element.latest.contact), data.contact);
  } finally {
    await soleBranch.evaluate((element) => element.remove());
  }
}

async function testEmptyBranchDraft(page, tag) {
  const contact = {
    oneOf: [
      {
        title: 'Email contact',
        type: 'object',
        properties: { email: { title: 'Email address', type: 'string' } },
        required: ['email'],
      },
      {
        title: 'Phone contact',
        type: 'object',
        properties: { phone: { type: 'string' } },
        required: ['phone'],
      },
    ],
  };
  const form = await mount(page, tag, contact, {});
  try {
    const email = form.getByRole('textbox', { name: /^(Email address|Имейл адрес)$/ });
    assert.equal(await email.count(), 0);
    await selectOneOf(page, oneOfTriggers(form), messages['Email contact']);
    await email.waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latest), { contact: {} });
    await email.fill('previous@example.com');
    await email.press('Tab');
    assert.deepEqual(await form.evaluate((element) => element.latest), {
      contact: { email: 'previous@example.com' },
    });
    await form.evaluate((element) => {
      element.data = { contact: {} };
    });
    await email.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((element) => element.latest), { contact: {} });
    await selectOneOf(page, oneOfTriggers(form), messages['Email contact']);
    await email.waitFor();
    await form.evaluate((element) => {
      element.data = {};
    });
    await email.waitFor({ state: 'hidden' });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testTabbedSelection(page, tag) {
  const form = await mount(page, tag, undefined, undefined, {
    variant: 'tab',
  });
  try {
    const email = form.getByRole('tab', { name: messages['Email contact'] });
    await email.waitFor();
    assert.equal(await email.getAttribute('aria-selected'), 'true');
    const phone = form.getByRole('tab', { name: messages['Phone contact'] });
    await phone.click();
    await form.getByRole('button', { name: messages['confirm.accept'] }).click();
    await form.getByRole('textbox', { name: /^(Phone number|Телефонен номер)$/ }).waitFor();
    await phone.and(page.locator(':focus')).waitFor();
    assert.equal(await phone.getAttribute('aria-selected'), 'true');
    assert.deepEqual(await form.evaluate((element) => element.latest.contact), {
      name: data.contact.name,
      kind: 'phone',
      phone: '',
    });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
