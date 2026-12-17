import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import config from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/schema.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

const vector = behavior.find(({ id }) => id === 'port-branch-feedback');
export const branchLengthMessage = /(?:(?:longer|more) than 5 characters|5 characters or fewer)/i;

async function assertDocument(page, form, expectedData, valid = true) {
  const element = await form.elementHandle();
  try {
    await page.waitForFunction((el) => el.latestValidity?.pending === false, element);
    assert.equal(await element.evaluate((el) => el.latestValidity.valid), valid);
    assert.deepEqual(await element.evaluate((el) => el.latestData), expectedData);
    assert.deepEqual(await element.evaluate((el) => el.latestErrors), []);
  } finally {
    await element.dispose();
  }
}

export async function testBranchFeedback(page, tag) {
  await testRequiredDiscriminator(page, tag);
  await testAbsentAnyOf(page, tag);
  await testSingleBranchPresentation(page, tag);
  await testAnyOfPendingTab(page, tag);
  await testAnyOfReferencedBranchChange(page, tag);
  await testAuthoredReadonlyReference(page, tag, 'anyOf');
  await testAuthoredReadonlyReference(page, tag, 'allOf');
  await testAllOfLayout(page, tag);
  await testAllOfReferenceSiblings(page, tag);
  await testAllOfAlongsideReference(page, tag);
  await testCombinedConjuncts(page, tag);
  await testObjectConjunctPermissions(page, tag);
  const scalarUI = (validateActiveBranch) => ({
    type: 'Control',
    scope: '#',
    options: { variant: 'tab', validateActiveBranch },
  });
  const scalar = await mountTemplateForm(page, tag, {
    schema: {
      anyOf: vector.input.schema.anyOf.map((part, index) => ({
        ...part,
        title: index === 0 ? 'Short text' : 'Long text',
      })),
    },
    uischema: scalarUI(true),
    data: vector.input.data,
  });
  try {
    const short = scalar.getByRole('tab', { name: 'Short text', exact: true });
    const long = scalar.getByRole('tab', { name: 'Long text', exact: true });
    await long.waitFor();
    assert.equal(await long.getAttribute('aria-selected'), 'true');
    await short.click();
    await scalar
      .getByText(branchLengthMessage)
      .waitFor({ state: vector.expected.localErrorWhenEnabled ? 'visible' : 'hidden' });
    await assertDocument(page, scalar, vector.input.data, vector.expected.documentValidThroughout);
    await long.click();
    await scalar.getByText(branchLengthMessage).waitFor({ state: 'hidden' });
    await short.click();
    await scalar.getByText(branchLengthMessage).waitFor();
    await scalar.evaluate((el) => {
      el.validationMode = 'ValidateAndHide';
    });
    await scalar.getByText(branchLengthMessage).waitFor({ state: 'hidden' });
    await scalar.evaluate((el, ui) => {
      el.validationMode = 'ValidateAndShow';
      el.uischema = ui;
    }, scalarUI(false));
    await short.click();
    await scalar
      .getByText(branchLengthMessage)
      .waitFor({ state: vector.expected.localErrorWhenDisabled ? 'visible' : 'hidden' });
    await assertDocument(page, scalar, vector.input.data);
  } finally {
    await scalar.evaluate((el) => el.remove());
  }

  const oneOf = await mountTemplateForm(page, tag, {
    schema: {
      oneOf: [
        { ...vector.input.schema.anyOf[0], title: 'Short text', default: 'OK' },
        { ...vector.input.schema.anyOf[1], title: 'Long text', default: 'New long value' },
      ],
    },
    uischema: scalarUI(true),
    data: vector.input.data,
  });
  try {
    await oneOf.getByText(branchLengthMessage).waitFor();
    await assertDocument(page, oneOf, vector.input.data);
    const long = oneOf.getByRole('tab', { name: 'Long text', exact: true });
    const dialog = oneOf.getByRole('dialog');
    await long.click();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await oneOf.getByText(branchLengthMessage).waitFor();
    await assertDocument(page, oneOf, vector.input.data);
    await long.click();
    await dialog.getByRole('button', { name: 'Confirm' }).click();
    await oneOf.getByText(branchLengthMessage).waitFor({ state: 'hidden' });
    assert.equal(await oneOf.getByRole('textbox').inputValue(), 'New long value');
    await assertDocument(page, oneOf, 'New long value');
  } finally {
    await oneOf.evaluate((el) => el.remove());
  }

  const sole = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { name: { type: 'string', title: 'Enclosing name' } },
      anyOf: [
        {
          type: 'object',
          title: 'Contact branch',
          properties: { text: { type: 'string', title: 'Branch text' } },
        },
      ],
    },
    uischema: scalarUI(true),
    data: { name: 'Ada', text: 'Keep this value' },
  });
  try {
    assert.equal(await sole.getByRole('textbox', { name: 'Enclosing name' }).inputValue(), 'Ada');
    assert.equal(
      await sole.getByRole('textbox', { name: 'Branch text' }).inputValue(),
      'Keep this value',
    );
    assert.equal(await sole.getByRole('tab').count(), 0);
    await assertDocument(page, sole, { name: 'Ada', text: 'Keep this value' });
  } finally {
    await sole.evaluate((el) => el.remove());
  }

  const publishedData = { branchFeedback: data.branchFeedback };
  const category = uischema.elements[0].elements.find(({ label }) => label === 'Branch feedback');
  const groups = category.elements[0].elements.filter(({ type }) => type === 'Group');
  const fixture = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { branchFeedback: schema.properties.branchFeedback } },
    uischema: { type: 'VerticalLayout', elements: groups },
    data: publishedData,
    config,
  });
  try {
    const short = fixture.getByRole('tab', { name: 'Short text', exact: true });
    const long = fixture.getByRole('tab', { name: 'Long text', exact: true });
    await short.nth(1).waitFor();
    assert.equal(await short.count(), 2);
    await short.nth(0).click();
    await short.nth(1).click();
    await fixture.getByText(branchLengthMessage).waitFor();
    assert.equal(await fixture.getByText(branchLengthMessage).count(), 1);
    await assertDocument(page, fixture, publishedData);
    await long.nth(0).click();
    await fixture.getByText(branchLengthMessage).waitFor({ state: 'hidden' });
    await assertDocument(page, fixture, publishedData);
  } finally {
    await fixture.evaluate((el) => el.remove());
  }
}

async function testSingleBranchPresentation(page, tag) {
  const presentations = [
    { keyword: 'anyOf', options: { variant: 'tab' } },
    { keyword: 'oneOf', options: { variant: 'tab' } },
    { keyword: 'oneOf', options: { format: 'cards' } },
  ];
  for (const { keyword, options } of presentations) {
    const form = await mountTemplateForm(page, tag, {
      schema: {
        type: 'object',
        properties: { alias: { type: 'string' } },
        [keyword]: [
          {
            type: 'object',
            title: 'Contact details',
            description: 'Use a personal name.',
            i18n: 'contactBranch',
            properties: { name: { type: 'string', minLength: 3, i18n: 'contactName' } },
          },
        ],
      },
      uischema: { type: 'Control', scope: '#', options },
      data: { alias: 'Example', name: 'A' },
      translations: {
        en: { 'contactName.error.custom': 'Enter at least three characters.' },
        bg: {
          'contactBranch.label': 'Данни за контакт',
          'contactBranch.description': 'Въведете лично име.',
        },
      },
    });
    try {
      const name = form.getByRole('textbox', { name: 'Name', exact: true });
      await name.waitFor();
      assert.equal(await name.inputValue(), 'A');
      assert.equal(await form.getByRole('textbox', { name: 'Alias' }).inputValue(), 'Example');
      if (options.format === 'cards') await form.locator('.jsonforms-card-field').waitFor();
      assert.equal(await form.getByRole('tab').count(), 0);
      assert.equal(await form.getByRole('combobox').count(), 0);
      assert.equal(await form.getByRole('radio').count(), 0);
      await form.getByText('Contact details', { exact: true }).waitFor({ timeout: 3000 });
      await form.getByText('Use a personal name.', { exact: true }).waitFor();
      await name.focus();
      await name.blur();
      await form.getByText('Enter at least three characters.', { exact: true }).waitFor();

      await form.evaluate((el) => (el.locale = 'bg'));
      await form.getByText('Данни за контакт', { exact: true }).waitFor();
      await form.getByText('Въведете лично име.', { exact: true }).waitFor();
      await name.fill('Ada');
      await name.press('Tab');
      await assertDocument(page, form, { alias: 'Example', name: 'Ada' });
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

export async function testRequiredDiscriminator(page, tag) {
  const branch = (title, kind) => ({
    type: 'object',
    title,
    required: ['kind'],
    properties: { kind: { const: kind } },
  });
  const choice = {
    type: 'object',
    properties: { kind: { type: 'string' } },
    oneOf: [branch('Email', 'email'), branch('Postal', 'postal')],
  };
  const guidance = 'Choose a delivery method.';
  const key = 'delivery/method~primary';
  for (const format of ['dropdown', 'tabs', 'cards']) {
    const field = (scope, label) => ({
      type: 'Control',
      scope,
      label,
      options: { format },
    });
    const valid = { kind: 'email' };
    const form = await mountTemplateForm(page, tag, {
      schema: {
        type: 'object',
        properties: {
          [key]: choice,
          backup: { ...choice, discriminator: { propertyName: 'kind' } },
        },
      },
      uischema: {
        type: 'VerticalLayout',
        elements: [
          field('#/properties/delivery~1method~0primary', 'Primary delivery'),
          field('#/properties/backup', 'Backup delivery'),
        ],
      },
      data: { [key]: {}, backup: valid },
      translations: { en: { 'oneOf.chooseKind': guidance } },
    });
    try {
      const role =
        format === 'cards'
          ? 'radiogroup'
          : format === 'dropdown'
            ? 'combobox'
            : tag === 'jsonforms-vue-antdv'
              ? 'group'
              : 'tablist';
      const selector = (label) => form.getByRole(role, { name: label, exact: true }).last();
      const primary = selector('Primary delivery');
      const backup = selector('Backup delivery');
      const feedback = form.getByText(guidance);
      await feedback.waitFor();
      assert.equal(await feedback.count(), 1);
      assert.equal(
        await primary.getAttribute('aria-invalid'),
        'true',
        `${tag} ${format} is invalid`,
      );
      assert.equal(await backup.getAttribute('aria-invalid'), 'false');
      assert.ok(
        await primary.evaluate((el, text) => {
          const root = el.getRootNode();
          const ids = el.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
          return ids.some((id) => root.getElementById(id)?.textContent.includes(text));
        }, guidance),
        `${tag} ${format} describes the missing choice`,
      );

      await form.evaluate((el) => {
        el.validationMode = 'ValidateAndHide';
      });
      await feedback.waitFor({ state: 'hidden' });
      assert.equal(await primary.getAttribute('aria-invalid'), 'false');
      await form.evaluate((el) => {
        el.validationMode = 'ValidateAndShow';
      });
      await feedback.waitFor();
      await form.evaluate(
        (el, data) => {
          el.data = data;
        },
        { [key]: valid, backup: {} },
      );
      await form.locator('[aria-invalid="true"]').and(backup).waitFor();
      assert.equal(await primary.getAttribute('aria-invalid'), 'false');
      await feedback.nth(1).waitFor({ state: 'hidden' });
      await feedback.waitFor();
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testObjectConjunctPermissions(page, tag) {
  const ui = { type: 'Control', scope: '#/properties/contact' };
  const initial = { contact: { name: 'Ada', email: 'a@example.com', city: 'Rome' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        address: {
          type: 'object',
          readOnly: true,
          properties: { city: { type: 'string' } },
        },
      },
      properties: {
        contact: {
          type: 'object',
          properties: { name: { type: 'string' } },
          allOf: [
            { type: 'object', properties: { email: { type: 'string' } } },
            { $ref: '#/definitions/address' },
          ],
        },
      },
    },
    uischema: ui,
    config: { separateReadonlyFromDisabled: true },
    data: initial,
  });
  const fields = form.getByRole('textbox');
  try {
    await assertObjectEditors(fields, false);
    await form.evaluate((el, uischema) => {
      el.uischema = {
        ...uischema,
        options: {
          detail: {
            type: 'VerticalLayout',
            elements: ['city', 'email', 'name'].map((field) => ({
              type: 'Control',
              scope: '#/properties/' + field,
            })),
          },
        },
      };
    }, ui);
    await form.getByRole('textbox', { name: 'City' }).waitFor();
    assert.equal(await fields.first().inputValue(), initial.contact.city);
    await assertObjectEditors(fields, false);

    await form.evaluate((el) => {
      const detail = el.uischema.options.detail;
      const [city, ...remaining] = detail.elements;
      el.uischema = {
        ...el.uischema,
        options: {
          detail: {
            ...detail,
            elements: [{ ...city, options: { readonly: false } }, ...remaining],
          },
        },
      };
    });
    assert.equal(await fields.first().isEditable(), true);
    assert.equal(await fields.nth(1).isEditable(), false);

    await form.evaluate((el) => {
      el.config = { separateReadonlyFromDisabled: true, readonly: false };
    });
    await assertObjectEditors(fields, true);

    await form.evaluate((el) => {
      el.readonly = true;
    });
    await assertObjectEditors(fields, false);
    await assertDocument(page, form, initial);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function assertObjectEditors(fields, editable) {
  await fields.nth(2).waitFor();
  assert.equal(await fields.count(), 3);
  for (const input of await fields.all()) {
    assert.equal(await input.isEnabled(), true);
    assert.equal(await input.isEditable(), editable);
  }
}

async function testCombinedConjuncts(page, tag) {
  const data = { quantity: 6 };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        upper: {
          properties: { quantity: { exclusiveMaximum: 19, multipleOf: 3 } },
          required: ['quantity'],
        },
      },
      allOf: [
        {
          properties: {
            quantity: {
              type: 'integer',
              exclusiveMinimum: 3,
              multipleOf: 2,
              default: 6,
              title: 'Quantity',
            },
          },
        },
        { $ref: '#/definitions/upper' },
      ],
    },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        detail: {
          type: 'VerticalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/quantity', options: { slider: true } },
          ],
        },
      },
    },
    data,
  });
  try {
    const slider = form.getByRole('slider');
    await slider.waitFor();
    assert.equal(await slider.getAttribute('aria-valuemin'), '6');
    assert.equal(await slider.getAttribute('aria-valuemax'), '18');
    await assertDocument(page, form, data);
    await slider.press('ArrowRight');
    await assertDocument(page, form, { quantity: 12 });
    await slider.press('End');
    const element = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.latestData?.quantity === 18, element);
    } finally {
      await element.dispose();
    }
    await assertDocument(page, form, { quantity: 18 });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testAuthoredReadonlyReference(page, tag, combinator) {
  const tabs = combinator === 'anyOf';
  const ui = { type: 'Control', scope: '#' };
  const data = { alias: 'Ada', email: 'ada@example.com', subject: 'Hello', phone: '123' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $ref: '#/$defs/contact',
      readOnly: true,
      properties: { alias: { type: 'string' } },
      $defs: {
        email: { type: 'object', properties: { email: { type: 'string' } } },
        contact: {
          type: 'object',
          [combinator]: [
            {
              title: 'Email details',
              $ref: '#/$defs/email',
              readOnly: true,
              properties: { subject: { type: 'string' } },
            },
            {
              title: 'Phone details',
              type: 'object',
              properties: { phone: { type: 'string' } },
            },
          ],
        },
      },
    },
    uischema: ui,
    data,
    config: { separateReadonlyFromDisabled: true },
  });
  try {
    const email = form.getByRole('textbox', { name: 'Email', exact: true });
    const phone = form.getByRole('textbox', { name: 'Phone', exact: true });
    const alias = form.getByRole('textbox', { name: 'Alias', exact: true });
    await email.waitFor({ timeout: 5000 });
    const subject = form.getByRole('textbox', { name: 'Subject', exact: true });
    assert.equal(await subject.inputValue({ timeout: 5000 }), data.subject);
    assert.equal(await email.isEditable(), false, `${tag} readonly ${combinator} email`);
    if (tabs) await form.getByRole('tab', { name: 'Phone details' }).click();
    await phone.waitFor({ timeout: 5000 });
    assert.equal(await phone.isEditable(), false, `${tag} readonly ${combinator} phone`);
    await alias.waitFor({ timeout: 5000 });
    assert.equal(await alias.inputValue(), data.alias);
    assert.equal(await alias.isEditable(), false);
    await assertDocument(page, form, data);

    await form.evaluate((el, ui) => {
      el.uischema = { ...ui, options: { readonly: false } };
    }, ui);
    if (tabs) await form.getByRole('tab', { name: 'Phone details' }).click();
    assert.equal(await phone.isEditable(), true);
    if (tabs) {
      await form.getByRole('tab', { name: 'Email details' }).click();
      await subject.waitFor({ timeout: 5000 });
      assert.equal(await alias.isEditable(), true);
      assert.equal(await subject.isEditable(), false);
      await form.evaluate((el) => (el.config = { readonly: false }));
      assert.equal(await subject.isEditable(), true);
      await form.getByRole('tab', { name: 'Phone details' }).click();
      await phone.waitFor();
    }
    await form.evaluate((el) => (el.readonly = true));
    assert.equal(await phone.isEditable(), false);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testAllOfReferenceSiblings(page, tag) {
  const initial = { name: 'Ada', alias: 'A', email: 'ada@example.com', phone: '123', city: 'Rome' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $ref: '#/$defs/contact',
      properties: { alias: { type: 'string', pattern: '^A' } },
      allOf: [{ properties: { city: { type: 'string' } } }],
      $defs: {
        contact: {
          type: 'object',
          properties: { name: { type: 'string' } },
          allOf: [{ $ref: '#/$defs/email', properties: { phone: { type: 'string' } } }],
        },
        email: { type: 'object', properties: { email: { type: 'string' } } },
      },
    },
    uischema: { type: 'Control', scope: '#' },
    data: initial,
  });
  const fields = form.getByRole('textbox');
  const values = () => fields.evaluateAll((inputs) => inputs.map(({ value }) => value));
  try {
    await form.getByRole('textbox', { name: 'City' }).waitFor({ timeout: 5000 });
    assert.deepEqual(await values(), Object.values(initial));
    await assertDocument(page, form, initial);

    await form.evaluate((el) => {
      el.uischemas = [
        {
          tester: (schema) => (schema.allOf?.length === 2 ? 2 : -1),
          uischema: {
            type: 'VerticalLayout',
            elements: ['city', 'phone', 'email', 'alias', 'name'].map((name) => ({
              type: 'Control',
              scope: '#/properties/' + name,
            })),
          },
        },
      ];
    });
    assert.deepEqual(await values(), Object.values(initial).reverse());
    const alias = form.getByRole('textbox', { name: 'Alias' });
    await alias.fill('wrong');
    await alias.press('Tab');
    await form.getByText(/pattern/i).waitFor({ timeout: 5000 });
    assert.equal(await form.evaluate((el) => el.latestValidity.valid), false);
    await alias.fill(initial.alias);
    await alias.press('Tab');
    await assertDocument(page, form, initial);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testAllOfAlongsideReference(page, tag) {
  const reference = {
    $ref: '#/$defs/contact',
    allOf: [{ properties: { city: { type: 'string', pattern: '^R' } } }],
  };
  for (const scoped of [false, true]) {
    const data = { name: 'Ada', city: 'Rome' };
    const form = await mountTemplateForm(page, tag, {
      schema: {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $defs: { contact: { type: 'object', properties: { name: { type: 'string' } } } },
        ...(scoped ? { type: 'object', properties: { contact: reference } } : reference),
      },
      uischema: { type: 'Control', scope: scoped ? '#/properties/contact' : '#' },
      data: scoped ? { contact: data } : data,
    });
    try {
      const city = form.getByRole('textbox', { name: 'City', exact: true });
      await city.waitFor({ timeout: 5000 });
      assert.equal(await city.inputValue(), data.city);
      const name = form.getByRole('textbox', { name: 'Name', exact: true });
      assert.equal(await name.inputValue(), data.name);
      await city.fill('Paris');
      await city.press('Tab');
      await form.getByText(/pattern/i).waitFor({ timeout: 5000 });
      assert.equal(await form.evaluate((el) => el.latestValidity.valid), false);
      await form.evaluate((el) => {
        el.ajv = {
          opts: { schemaId: '$id', ignoreKeywordsWithRef: true },
          getSchema() {},
          compile: () => () => true,
        };
      });
      await city.waitFor({ state: 'hidden', timeout: 5000 });
      await name.fill('Grace');
      await name.press('Tab');
      const current = await form.evaluate((el) => el.latestData);
      assert.deepEqual(scoped ? current.contact : current, { name: 'Grace', city: 'Paris' });
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function testAllOfLayout(page, tag) {
  const control = { type: 'Control', scope: '#/properties/contact' };
  const initial = { contact: { name: 'Ada', email: 'a@example.com', city: 'Rome' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: {
        address: {
          type: 'object',
          properties: { city: { type: 'string', title: 'City' } },
          required: ['city'],
        },
      },
      properties: {
        contact: {
          type: 'object',
          properties: { name: { type: 'string', title: 'Name' } },
          allOf: [
            {
              type: 'object',
              properties: { email: { type: 'string', title: 'Email', pattern: '@' } },
              required: ['email'],
            },
            { $ref: '#/definitions/address' },
          ],
        },
      },
    },
    uischema: control,
    data: initial,
  });
  try {
    const fields = form.getByRole('textbox');
    const values = () => fields.evaluateAll((inputs) => inputs.map(({ value }) => value));
    const email = form.getByRole('textbox', { name: 'Email', exact: true });
    await form.getByRole('textbox', { name: 'City' }).waitFor();
    assert.deepEqual(await values(), Object.values(initial.contact));
    assert.equal(await form.getByRole('tab').count(), 0);
    await assertDocument(page, form, initial);

    await email.fill('invalid');
    await email.press('Tab');
    await form.getByText(/pattern/i).waitFor();
    assert.equal(await form.evaluate((element) => element.latestValidity.valid), false);
    await email.fill(initial.contact.email);
    await email.press('Tab');
    await assertDocument(page, form, initial);

    await showRegisteredAllOf(page, form, control, initial);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function showRegisteredAllOf(page, form, control, initial) {
  await form.evaluate((el) => {
    const layout = (label, fields) => ({
      type: 'VerticalLayout',
      elements: [
        { type: 'Label', text: label },
        ...fields.map((field) => ({ type: 'Control', scope: '#/properties/' + field })),
      ],
    });
    el.uischemas = [
      { tester: () => 1, uischema: layout('Lower rank', ['name']) },
      {
        tester: (schema, scope, path) =>
          schema.allOf && scope === '#/properties/contact' && path === 'contact' ? 2 : -1,
        uischema: layout('Combined contact', ['city', 'email', 'name']),
      },
    ];
  });
  await form.getByText('Combined contact', { exact: true }).waitFor();
  const fields = form.getByRole('textbox');
  const values = () => fields.evaluateAll((inputs) => inputs.map(({ value }) => value));
  assert.deepEqual(await values(), Object.values(initial.contact).reverse());
  assert.equal(await form.getByText('Lower rank', { exact: true }).count(), 0);
  await assertDocument(page, form, initial);

  const inline = {
    type: 'VerticalLayout',
    elements: [
      { type: 'Label', text: 'Inline contact' },
      { type: 'Control', scope: '#/properties/city' },
    ],
  };
  await form.evaluate(
    (el, ui) => {
      el.uischema = ui;
      el.readonly = true;
    },
    { ...control, options: { detail: inline } },
  );
  await form.getByText('Inline contact', { exact: true }).waitFor();
  assert.deepEqual(await values(), [initial.contact.city]);
  assert.equal(await form.getByRole('textbox', { name: 'City' }).isEditable(), false);

  await form.evaluate((el, control) => {
    el.uischema = { ...control, options: { detail: 'GENERATE' } };
  }, control);
  await form.getByText('Inline contact', { exact: true }).waitFor({ state: 'hidden' });
  assert.deepEqual(await values(), Object.values(initial.contact));
}

async function testAbsentAnyOf(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      required: ['contact'],
      properties: {
        contact: {
          anyOf: [
            {
              type: 'object',
              title: 'Email',
              required: ['email'],
              properties: { email: { type: 'string', title: 'Email address' } },
            },
            {
              type: 'object',
              title: 'Phone',
              required: ['phone'],
              properties: { phone: { title: 'Phone number', type: 'string' } },
            },
          ],
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/contact', label: 'Contact' },
    data: {},
  });
  try {
    const phone = form.getByRole('tab', { name: 'Phone', exact: true });
    const phoneField = form.getByRole('textbox', { name: 'Phone number' });
    await phone.waitFor();
    assert.equal(await form.locator('[role="tab"][aria-selected="true"]').count(), 0);
    assert.equal(await form.getByRole('textbox').count(), 0);
    await form.getByText(/required/i).waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData), {});

    const populated = { contact: { phone: '555-1234' } };
    await form.evaluate((element, data) => {
      element.data = data;
    }, populated);
    await phoneField.waitFor();
    assert.equal(await phoneField.inputValue(), populated.contact.phone);
    assert.equal(await phone.getAttribute('aria-selected'), 'true');
    await assertDocument(page, form, populated);

    await form.evaluate((element) => {
      element.data = {};
    });
    await phoneField.waitFor({ state: 'hidden' });
    assert.equal(await form.locator('[role="tab"][aria-selected="true"]').count(), 0);
    await form.getByRole('tab', { name: 'Email', exact: true }).click();
    await form.getByRole('textbox', { name: 'Email address' }).waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData), {});
    assert.equal(await form.getByRole('dialog').count(), 0);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testAnyOfReferencedBranchChange(page, tag) {
  const schema = {
    type: 'object',
    definitions: {
      first: { title: 'Short text', type: 'string', maxLength: 5 },
      second: { title: 'Free text', type: 'string' },
    },
    properties: {
      selection: { anyOf: [{ $ref: '#/definitions/first' }, { $ref: '#/definitions/second' }] },
    },
  };
  const data = { selection: 'Imported text' };
  const form = await mountTemplateForm(page, tag, {
    schema,
    uischema: { type: 'Control', scope: '#/properties/selection', options: { variant: 'tab' } },
    data,
  });
  const short = form.getByRole('tab', { name: 'Short text', exact: true });
  const free = form.getByRole('tab', { name: 'Free text', exact: true });
  const active = form.locator('[role="tab"][aria-selected="true"]');
  try {
    await free.and(active).waitFor({ timeout: 5000 });
    await short.click();
    await short.and(active).waitFor({ timeout: 5000 });

    await form.evaluate((el) => {
      el.schema = {
        ...el.schema,
        properties: { ...el.schema.properties, other: { type: 'string' } },
      };
    });
    await short.and(active).waitFor({ timeout: 5000 });

    await form.evaluate((el) => {
      el.schema = {
        ...el.schema,
        definitions: { ...el.schema.definitions, first: { title: 'Quantity', type: 'integer' } },
      };
    });
    await form.getByRole('tab', { name: 'Quantity', exact: true }).waitFor({ timeout: 5000 });
    await free.and(active).waitFor({ timeout: 5000 });
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);

    await form.evaluate((el, schema) => (el.schema = schema), schema);
    await short.waitFor({ timeout: 5000 });
    assert.equal(await free.getAttribute('aria-selected'), 'true');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testAnyOfPendingTab(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      anyOf: [
        {
          title: 'Quantity',
          type: 'object',
          required: ['quantity'],
          properties: { quantity: { type: 'integer' } },
        },
        { title: 'Notes', type: 'object', properties: { note: { type: 'string' } } },
      ],
    },
    uischema: { type: 'Control', scope: '#' },
    data: { quantity: 2 },
  });
  const quantityTab = form.getByRole('tab', { name: 'Quantity', exact: true });
  const notesTab = form.getByRole('tab', { name: 'Notes', exact: true });
  const quantity = form.getByLabel('Quantity', { exact: true }).and(form.locator('input'));
  const note = form.getByRole('textbox', { name: 'Note', exact: true });
  try {
    await quantity.fill('2.5');
    await form.getByText('Enter a whole number.', { exact: true }).waitFor();
    await notesTab.click();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await quantityTab.getAttribute('aria-selected'), 'true');
    assert.equal(await quantity.inputValue(), '2.5');
    assert.equal(await note.count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestData), { quantity: 2 });

    await quantity.fill('7');
    await notesTab.click();
    await note.waitFor();
    assert.equal(await notesTab.getAttribute('aria-selected'), 'true');
    await assertDocument(page, form, { quantity: 7 });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
