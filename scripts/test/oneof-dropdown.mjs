import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/combinators/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/combinators/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/combinators/uischema.json' with { type: 'json' };
import removal from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/schema.json' with { type: 'json' };

import { oneOfTriggers, selectOneOf, waitForOneOfLabel } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';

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
  await testUnselectedTabs(page, tag);
  await testReferencedOneOfReadonly(page, tag);
  await testReferencedEnclosingFields(page, tag);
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

async function testReferencedOneOfReadonly(page, tag) {
  for (const { format, scoped } of [
    { scoped: true },
    {},
    { format: 'tabs' },
    { format: 'cards' },
  ]) {
    const reference = {
      $ref: '#/$defs/contact',
      allOf: [{ readOnly: true }],
    };
    const form = await mountTemplateForm(page, tag, {
      schema: {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $defs: { contact: schema.properties.contact },
        ...(scoped ? { type: 'object', properties: { contact: reference } } : reference),
      },
      uischema: {
        type: 'Control',
        scope: scoped ? '#/properties/contact' : '#',
        options: { format, confirmation: { branchChange: 'always' } },
      },
      config: { separateReadonlyFromDisabled: true },
      data: scoped ? { contact: data.contact } : data.contact,
    });
    const email = form.getByRole('textbox', { name: /Email address/ });
    const confirm = page.getByRole('dialog', { name: 'Change selection?', exact: true });
    try {
      await email.waitFor({ timeout: 5000 }).catch(async (error) => {
        const fields = await form.evaluate((el) =>
          [...el.shadowRoot.querySelectorAll('input, [role="tab"], [role="radio"], label')].map(
            (field) => [field.tagName, field.textContent, field.getAttribute('aria-selected')],
          ),
        );
        throw new Error(
          `${tag} ${format ?? 'dropdown'} ${scoped ? 'property' : 'root'}: ${JSON.stringify(fields)}`,
          { cause: error },
        );
      });
      assert.equal(await email.isEditable(), false);
      await form.evaluate((el) => {
        el.uischema = { ...el.uischema, options: { ...el.uischema.options, readonly: false } };
      });
      assert.equal(await email.isEditable(), true);
      if (format === 'cards') {
        await form.getByRole('radio', { name: 'Phone contact', exact: true }).press('Space');
      } else if (format === 'tabs') {
        await form.getByRole('tab', { name: 'Phone contact', exact: true }).click();
      } else {
        await selectOneOf(page, oneOfTriggers(form), 'Phone contact');
      }
      await confirm.waitFor();
      await form.evaluate((el) => (el.readonly = true));
      await confirm.waitFor({ state: 'hidden' });
      assert.equal(await email.isEditable(), false);
      assert.deepEqual(
        await form.evaluate(
          (el, scoped) => (scoped ? el.latestData.contact : el.latestData),
          scoped,
        ),
        data.contact,
      );
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testReferencedEnclosingFields(page, tag) {
  const contact = schema.properties.contact;
  for (const format of ['dropdown', 'tabs', 'cards']) {
    const form = await mountTemplateForm(page, tag, {
      schema: {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $ref: '#/$defs/contact',
        properties: { alias: { type: 'string' } },
        $defs: {
          phone: { ...contact.oneOf[1], type: 'object' },
          contact: {
            ...contact,
            oneOf: [
              contact.oneOf[0],
              {
                $ref: '#/$defs/phone',
                readOnly: true,
                properties: { extension: { type: 'string', default: '42' } },
                required: ['extension'],
              },
            ],
          },
        },
      },
      uischema: { type: 'Control', scope: '#', options: { format } },
      data: { ...data.contact, alias: 'Ada' },
      validationMode: 'NoValidation',
    });
    try {
      const phone = 'Phone contact';
      if (format === 'cards') await form.getByRole('radio', { name: phone }).press('Space');
      else if (format === 'tabs') await form.getByRole('tab', { name: phone }).click();
      else await selectOneOf(page, oneOfTriggers(form), phone);
      const confirm = page.getByRole('dialog', { name: 'Change selection?' });
      await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
      const alias = form.getByRole('textbox', { name: 'Alias', exact: true });
      await alias.waitFor({ timeout: 5000 });
      assert.equal(await alias.inputValue(), 'Ada');
      const extension = form.getByRole('textbox', { name: 'Extension', exact: true });
      assert.equal(await extension.inputValue({ timeout: 5000 }), '42');
      assert.equal(await extension.isEditable(), false);
      assert.equal(await alias.isEditable(), true);
      await form.evaluate((el) => (el.config = { readonly: false }));
      assert.equal(await extension.isEditable(), true);
      const next = await form.evaluate((el) => el.latestData);
      assert.equal(next.alias, 'Ada');
      assert.equal(next.extension, '42');
      assert.equal(next.name, data.contact.name);
      assert.equal(next.email, undefined);
    } finally {
      await form.evaluate((el) => el.remove());
    }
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

async function testUnselectedTabs(page, tag) {
  const contact = { name: 'Shared contact name' };
  const form = await mount(page, tag, undefined, contact, { format: 'tabs' });
  const emailTab = form.getByRole('tab', { name: messages['Email contact'] });
  const name = form.getByRole('textbox', { name: /^(Contact name|Име за контакт)$/ });
  const emailInput = form.getByRole('textbox', { name: /^(Email address|Имейл адрес)$/ });
  const selected = form.getByRole('tab', { selected: true });
  try {
    await emailTab.waitFor();
    assert.deepEqual(await selected.allTextContents(), [], `${tag} selects a branch on mount`);
    assert.equal(await emailInput.count(), 0);
    const focusedTab = emailTab.and(page.locator(':focus'));
    await name.focus();
    for (let step = 0; step < 3 && (await focusedTab.count()) === 0; step++) {
      await page.keyboard.press('Tab');
    }
    await focusedTab.waitFor();
    assert.equal(await selected.count(), 0);
    assert.deepEqual(await form.evaluate((element) => element.latest.contact), contact);

    await page.keyboard.press('Enter');
    await emailInput.waitFor();
    await emailTab.and(page.locator(':focus')).waitFor();
    assert.equal(await emailTab.getAttribute('aria-selected'), 'true');
    assert.deepEqual(await form.evaluate((element) => element.latest.contact), {
      ...contact,
      kind: 'email',
    });
    await form.evaluate((element, contact) => {
      element.data = { contact };
    }, contact);
    await selected.waitFor({ state: 'hidden' });
    await emailInput.waitFor({ state: 'hidden' });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
