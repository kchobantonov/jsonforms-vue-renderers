import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/uischema.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/data.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/translations.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

async function mount(page, tag, tabs, vertical = false) {
  await page.evaluate(
    ({ tag, tabs, vertical, schema, uischema, config, data, translations }) => {
      const element = Object.assign(document.createElement(tag), {
        schema,
        config,
        data,
        translations,
      });
      element.uischema =
        tabs || vertical
          ? {
              ...uischema,
              elements: uischema.elements.map((entry) =>
                entry.type !== 'Categorization'
                  ? entry
                  : {
                      ...entry,
                      options: tabs ? { vertical } : { ...entry.options, vertical },
                      elements: entry.elements.map((category, index) =>
                        tabs && index === 1
                          ? {
                              ...category,
                              options: { showValidationIndicator: false },
                            }
                          : category,
                      ),
                    },
              ),
            }
          : uischema;
      document.body.append(element);
    },
    { tag, tabs, vertical, schema, uischema, config, data, translations },
  );
  return page.locator(tag).last();
}

const marker = (form, name) => form.getByRole('img', { name, exact: true });
const unmount = (form) => form.evaluate((el) => el.remove());

async function checkStepper(page, tag) {
  const form = await mount(page, tag, false);
  await marker(form, 'This section contains errors').first().waitFor();
  assert.equal(await marker(form, 'This section contains errors').count(), 4);
  const populated = marker(form, 'Section contains data');
  await populated.waitFor();
  assert.equal(await populated.getAttribute('title'), 'Section contains data');
  assert.equal(await marker(form, 'This section contains errors').first().textContent(), '!');

  await form.evaluate((el) => {
    el.config = {
      ...el.config,
      jsonformsExtended: { ...el.config.jsonformsExtended, showValidationIndicatorCount: true },
    };
    el.locale = 'bg';
  });
  const count = marker(form, '1 грешка в този раздел');
  await count.first().waitFor();
  assert.equal(await count.count(), 2);
  assert.equal(await count.first().textContent(), '1');
  if (tag === 'jsonforms-vue-vuetify') {
    await count.first().hover();
    await page.getByRole('tooltip').getByText('1 грешка в този раздел', { exact: true }).waitFor();
  } else {
    assert.equal(await count.first().getAttribute('title'), '1 грешка в този раздел');
  }
  await marker(form, 'Разделът съдържа данни').waitFor();

  await form.evaluate((el) => {
    el.locale = 'en';
    el.validationMode = 'ValidateAndHide';
    el.additionalErrors = [
      {
        instancePath: '/emergencyContact/phone',
        schemaPath: '#/phone',
        keyword: 'host',
        params: {},
        message: 'Review this contact',
      },
    ];
  });
  const hostCount = marker(form, '1 error in this section');
  await hostCount.first().waitFor();
  assert.equal(await hostCount.count(), 2);
  await form.evaluate((el) => {
    el.validationMode = 'NoValidation';
  });
  await hostCount.first().waitFor();
  assert.equal(await hostCount.count(), 2);
  await form.evaluate((el) => {
    el.additionalErrors = [];
  });
  await hostCount.first().waitFor({ state: 'hidden' });
  await unmount(form);
}

async function checkTabs(page, tag) {
  const form = await mount(page, tag, true);
  const inactive = form.getByRole('tab', { name: /^Composite cells/ });
  await inactive.getByRole('img', { name: 'This section contains errors' }).waitFor();
  assert.equal(await inactive.getAttribute('aria-selected'), 'false');
  const compliance = form.getByRole('tab', { name: 'Compliance', exact: true });
  assert.equal(await compliance.getByRole('img').count(), 0);
  await compliance.click();
  await form.getByText('Certifications', { exact: true }).first().waitFor();
  assert.equal(
    await form.locator('.jsonforms-detail-toolbar-actions [data-container-validation]').count(),
    0,
  );

  await form.evaluate((el) => {
    el.data = { ...el.data, certifications: [] };
  });
  const ownError = form.locator('.jsonforms-container-own-errors');
  await ownError.waitFor();
  assert.ok((await ownError.textContent()).trim().length);
  assert.equal(await compliance.getByRole('img').count(), 0);
  await unmount(form);
}

export async function testContainerValidation(page, tag) {
  await checkStepper(page, tag);
  await checkTabs(page, tag);
  await checkSectionDisclosure(page, tag);
  await checkGroupWithoutHeader(page, tag);
  if (tag === 'jsonforms-vue-vuetify') {
    for (const tabs of [false, true]) {
      const form = await mount(page, tag, tabs, true);
      await marker(form, 'This section contains errors').first().waitFor();
      assert.equal(await marker(form, 'This section contains errors').count(), tabs ? 3 : 4);
      await unmount(form);
    }
  }
}

async function checkGroupWithoutHeader(page, tag) {
  const field = { type: 'Control', scope: '#/properties/name', i18n: 'contactName' };
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { name: { type: 'string', minLength: 4 } } },
    data: { name: 'x' },
    config: {
      jsonformsExtended: { showValidationIndicator: true, showValidationIndicatorCount: true },
    },
    translations: { en: { 'contactName.error.custom': 'Enter a longer name.' } },
    uischema: { type: 'Group', label: false, elements: [field] },
  });
  try {
    const input = form.getByRole('textbox', { name: 'Name', exact: true });
    const open = form.getByRole('button', { name: 'Show error details' });
    const indicator = marker(form, '1 error in this section');
    await input.waitFor();
    assert.equal(await input.inputValue(), 'x');
    await input.focus();
    await input.blur();
    await form.getByText('Enter a longer name.', { exact: true }).waitFor();
    const headings = form.locator(
      '.ant-card-head, .v-card-title, legend, [data-group-region="header"]',
    );
    assert.equal(await headings.count(), 0);
    assert.equal(await open.count(), 0);
    assert.equal(await indicator.count(), 0);

    await form.evaluate((el) => (el.uischema = { ...el.uischema, label: 'Contact details' }));
    await indicator.waitFor();
    await open.press('Enter');
    await form.getByRole('region', { name: '1 error in this section' }).waitFor();

    const footer = { type: 'Label', slot: 'footer', text: 'Contact footer' };
    await form.evaluate(
      (el, elements) => (el.uischema = { type: 'Group', label: false, elements }),
      [field, footer],
    );
    await form.getByText(footer.text, { exact: true }).waitFor();
    assert.equal(await headings.count(), 0);
    assert.equal(await open.count(), 0);
    assert.equal(await indicator.count(), 0);

    const header = { type: 'Label', slot: 'header', text: 'Contact header' };
    await form.evaluate(
      (el, header) =>
        (el.uischema = { ...el.uischema, elements: [...el.uischema.elements, header] }),
      header,
    );
    await form.getByText(header.text, { exact: true }).waitFor();
    await indicator.waitFor();
    await open.waitFor();
  } finally {
    await unmount(form);
  }
}

async function checkSectionDisclosure(page, tag) {
  const contact = {
    type: 'Control',
    scope: '#/properties/contact',
    i18n: 'contactField',
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        contact: { type: 'string', minLength: 4 },
        other: { type: 'string', minLength: 4 },
      },
    },
    data: { contact: 'x', other: 'y' },
    config: { jsonformsExtended: { showValidationIndicator: true } },
    translations: {
      en: {
        'contactField.label': 'Contact address',
        'contactField.error.custom': 'Review the contact address.',
      },
    },
    uischema: {
      type: 'Categorization',
      elements: [
        {
          type: 'Category',
          label: 'Contact',
          elements: [
            {
              type: 'Group',
              label: 'Contact details',
              options: { collapsible: true, collapsed: true },
              elements: [contact],
            },
          ],
        },
        {
          type: 'Category',
          label: 'Other',
          elements: [{ type: 'Control', scope: '#/properties/other' }],
        },
      ],
    },
  });
  const open = form.getByRole('button', { name: 'Show error details', exact: true });
  const summary = form.getByRole('region', { name: '1 error in this section' });
  if (tag === 'jsonforms-vue-vuetify') {
    const contactTab = form.getByRole('tab', { name: /^Contact/ });
    const otherTab = form.getByRole('tab', { name: /^Other/ });
    const tooltip = page.getByRole('tooltip');
    await contactTab.locator('[data-container-validation]').hover();
    await tooltip.getByText('Contact address: Review the contact address.').waitFor();
    await otherTab.locator('[data-container-validation]').hover();
    await tooltip.getByRole('listitem').getByText('Other:', { exact: true }).waitFor();
    assert.equal(await contactTab.getAttribute('aria-selected'), 'true');
    assert.equal(await open.count(), 1);
    await open.press('Enter');
    await summary.getByText('Contact address: Review the contact address.').waitFor();
    assert.equal(await form.getByRole('textbox', { name: 'Contact address' }).count(), 0);
    await unmount(form);
    return;
  }
  await open.first().press('Enter');
  await summary.getByText('Contact address: Review the contact address.').waitFor();
  assert.equal(await summary.getAttribute('aria-label'), '1 error in this section');
  await form.getByRole('button', { name: 'Hide error details', exact: true }).press('Enter');
  await open.nth(1).press('Enter');
  await summary.getByText('Contact address: Review the contact address.').waitFor();
  assert.equal(await form.getByRole('textbox', { name: 'Contact address' }).count(), 0);
  const other = form.getByRole('tab', { name: /^Other/ });
  await other.click();
  await summary.waitFor({ state: 'hidden' });
  await open.press('Enter');
  await summary
    .getByRole('listitem')
    .getByText(/^other$/i)
    .waitFor();
  assert.equal(await summary.getByText('Contact address', { exact: true }).count(), 0);
  await unmount(form);
}

export async function testValidatorLocalization(page, tag) {
  const original = { email: 'invalid', code: 'X' };
  const form = await mountTemplateForm(page, tag, {
    locale: 'en',
    schema: {
      type: 'object',
      required: ['city'],
      properties: {
        email: { type: 'string', format: 'email' },
        code: { type: 'string', minLength: 3, errorMessage: { minLength: 'Code is too short' } },
        city: { type: 'string' },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: ['email', 'code', 'city'].map((key) => ({
        type: 'Control',
        scope: `#/properties/${key}`,
      })),
    },
    translations: {
      bg: { 'error.errorMessage.Code is too short': 'Въведете поне {limit} знака.' },
    },
    data: original,
  });
  const email = form.getByRole('textbox', { name: 'Email' });
  await form.getByText(/must match format/).waitFor();
  await form.getByText('Code is too short', { exact: true }).waitFor();
  await email.focus();

  await form.evaluate((el) => {
    el.locale = 'bg-BG';
  });
  await form.getByText('трябва да съответства на формата "email"', { exact: true }).waitFor();
  await form.getByText('Въведете поне 3 знака.', { exact: true }).waitFor();
  await form.getByText('полето е задължително', { exact: true }).waitFor();
  assert.equal(await email.inputValue(), original.email);
  assert.ok(await email.evaluate((input) => input.getRootNode().activeElement === input));
  assert.deepEqual(await form.evaluate((el) => el.latestData), original);

  await form.evaluate((el) => {
    el.locale = 'pt_br';
  });
  await form.getByText('deve corresponder ao formato "email"', { exact: true }).waitFor();
  await form.evaluate((el) => {
    el.translations = {
      ...el.translations,
      'pt-BR': { 'email.error.format': 'Verifique o e-mail.' },
    };
  });
  await form.getByText('Verifique o e-mail.', { exact: true }).waitFor();

  await form.evaluate((el) => {
    el.locale = 'en';
  });
  await form.getByText(/must match format/).waitFor();
  await form.getByText('Code is too short', { exact: true }).waitFor();
  assert.deepEqual(
    (
      await form.evaluate((el) =>
        el.latestErrors.map(({ instancePath, keyword }) => [instancePath, keyword]),
      )
    ).sort(),
    [
      ['', 'required'],
      ['/code', 'minLength'],
      ['/email', 'format'],
    ].sort(),
  );
  await form.evaluate((el) => {
    el.customValidationCalls = 0;
    el.ajv = {
      opts: { schemaId: '$id' },
      getSchema() {},
      compile() {
        const validate = () => {
          el.customValidationCalls++;
          return false;
        };
        validate.errors = [
          {
            keyword: 'format',
            instancePath: '/email',
            schemaPath: '#/properties/email/format',
            params: { format: 'email' },
            message: 'Message from the host validator.',
          },
        ];
        return validate;
      },
    };
  });
  const custom = form.getByText('Message from the host validator.', { exact: true });
  await custom.waitFor();
  const validations = await form.evaluate((el) => el.customValidationCalls);
  assert.ok(validations > 0);
  await form.evaluate((el) => {
    el.locale = 'bg';
    el.translations = { ...el.translations, bg: { 'email.label': 'Поща' } };
  });
  await form.getByRole('textbox', { name: 'Поща', exact: true }).waitFor();
  assert.ok(await custom.isVisible());
  assert.equal(await form.evaluate((el) => el.customValidationCalls), validations);
  assert.deepEqual(await form.evaluate((el) => el.latestData), original);
  await unmount(form);
}

export async function testObjectValidation(page, tag) {
  const field = (name) => ({ type: 'Control', scope: `#/properties/${name}` });
  const object = (type, name) => ({
    ...field(name),
    i18n: name,
    label: name === 'contact' ? false : undefined,
    options: {
      detail: {
        type,
        label: name === 'account' ? 'Account' : undefined,
        elements: [field('name'), field('city')],
      },
    },
  });
  const objectSchema = {
    type: 'object',
    minProperties: 2,
    required: ['name'],
    properties: { name: { type: 'string', minLength: 2 }, city: { type: 'string' } },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { account: objectSchema, contact: objectSchema },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [object('Group', 'account'), object('VerticalLayout', 'contact')],
    },
    translations: {
      en: {
        'account.error.custom': 'Complete the account details.',
        'contact.error.custom': 'Complete the contact details.',
      },
      bg: {
        'account.error.custom': 'Попълнете данните за профила.',
        'contact.error.custom': 'Попълнете данните за контакт.',
      },
    },
    data: { account: {}, contact: {} },
  });
  const marker = form.getByRole('img', { name: 'Complete the account details.', exact: true });
  const inline = form.getByText('Complete the contact details.', { exact: true });
  await marker.waitFor();
  await inline.waitFor();
  assert.equal(await form.locator('[data-object-validation]').count(), 2);
  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await form.getByRole('img', { name: 'Попълнете данните за профила.', exact: true }).waitFor();
  await form.getByText('Попълнете данните за контакт.', { exact: true }).waitFor();
  await form.evaluate((el) => {
    // The object now has both properties, but a field remains invalid.
    el.data = { account: { name: 'X', city: 'Sofia' }, contact: { name: 'X', city: 'Sofia' } };
  });
  await form.locator('[data-object-validation]').first().waitFor({ state: 'hidden' });
  assert.equal(await form.evaluate((el) => el.latestErrors.length), 2);
  await form.evaluate((el) => {
    el.validationMode = 'ValidateAndHide';
    el.additionalErrors = [
      {
        instancePath: '/contact',
        schemaPath: '#/host',
        keyword: 'host',
        params: {},
        message: 'Contact review required.',
      },
    ];
  });
  await form.getByText('Попълнете данните за контакт.', { exact: true }).waitFor();
  assert.equal(await form.locator('[data-object-validation]').count(), 1);
  await unmount(form);
}

export async function testObjectBoundaries(page, tag) {
  const dynamic = { type: 'object', additionalProperties: { type: 'string' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        mixed: { ...dynamic, properties: { known: { type: 'string' } } },
        bag: { ...dynamic, minProperties: 2 },
        untitled: { ...dynamic, title: 'Suppressed title' },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/mixed',
          label: 'Superseded title',
          options: {
            detail: {
              type: 'Group',
              label: 'Authored title',
              i18n: 'authored',
              elements: [
                {
                  type: 'Group',
                  label: 'Inner group',
                  elements: [{ type: 'Control', scope: '#/properties/known' }],
                },
              ],
            },
          },
        },
        {
          type: 'Control',
          scope: '#/properties/bag',
          label: 'Bag title',
          i18n: 'bag',
          options: { detail: { type: 'VerticalLayout', elements: [] } },
        },
        { type: 'Control', scope: '#/properties/untitled', label: false },
      ],
    },
    translations: {
      en: { 'authored.label': 'Translated group', 'bag.error.custom': 'Complete the bag.' },
    },
    data: {
      mixed: { known: 'Static', existing: 'Dynamic' },
      bag: { contents: 'Bag' },
      untitled: { hidden: 'Shown' },
    },
  });
  const groupSelector = tag.endsWith('antdv')
    ? '.ant-card'
    : tag.endsWith('shadcn')
      ? 'fieldset'
      : '.v-card';
  const outer = form
    .locator(groupSelector)
    .filter({ has: page.getByText('Translated group', { exact: true }) });
  const inner = outer
    .locator(groupSelector)
    .filter({ has: page.getByText('Inner group', { exact: true }) });
  const additional = '[class$="-additional-properties"]';
  await outer.getByRole('textbox', { name: 'existing', exact: true }).waitFor();
  assert.equal(await outer.locator(additional).count(), 1);
  assert.equal(await inner.locator(additional).count(), 0);
  assert.equal(await form.getByText('Translated group', { exact: true }).count(), 1);
  assert.equal(await form.getByText('Superseded title', { exact: true }).count(), 0);

  const bag = form
    .locator('[data-object-boundary]')
    .filter({ has: page.getByText('Bag title', { exact: true }) });
  await bag.getByRole('textbox', { name: 'contents', exact: true }).waitFor();
  await bag.getByRole('img', { name: 'Complete the bag.', exact: true }).waitFor();
  assert.equal(await form.locator('[data-object-boundary]').count(), 1);
  assert.equal(await bag.locator(additional).count(), 1);

  await form.getByRole('textbox', { name: 'hidden', exact: true }).waitFor();
  assert.equal(await form.getByText('Suppressed title', { exact: true }).count(), 0);
  await unmount(form);
}
