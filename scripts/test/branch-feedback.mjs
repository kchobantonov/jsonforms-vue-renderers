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
  await testAbsentAnyOf(page, tag);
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
