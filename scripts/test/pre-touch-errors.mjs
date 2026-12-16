import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testPreTouchErrors(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', title: 'Name' },
        date: { type: 'string', format: 'date', title: 'Date' },
      },
      required: ['name', 'date'],
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/name' },
        { type: 'Control', scope: '#/properties/date' },
      ],
    },
    data: {},
    translations: {
      en: {
        'name.error.required': 'Tell us your name.',
        'date.error.required': 'Choose a date.',
      },
    },
    config: {
      enableFilterErrorsBeforeTouch: true,
      filterErrorKeywordsBeforeTouch: ['required'],
    },
    additionalErrors: [
      {
        keyword: 'server',
        instancePath: '/name',
        schemaPath: '',
        params: {},
        message: 'A verification step is required.',
      },
      {
        keyword: 'server',
        instancePath: '/date',
        schemaPath: '',
        params: {},
        message: 'This date needs approval.',
      },
    ],
  });
  const name = form.getByRole('textbox', { name: 'Name', exact: true });
  const date = form.getByRole('textbox', { name: 'Date', exact: true });
  const requiredName = form.getByText('Tell us your name.');
  const requiredDate = form.getByText('Choose a date.');
  const serverName = form.getByText('A verification step is required.');
  const serverDate = form.getByText('This date needs approval.');
  try {
    await serverName.waitFor();
    await serverDate.waitFor();
    assert.equal(await requiredName.count(), 0);
    assert.equal(await requiredDate.count(), 0);
    const { valid, errors, additionalErrors } = await form.evaluate(
      (element) => element.latestValidity,
    );
    assert.equal(valid, false);
    assert.equal(errors.length, 2);
    assert.equal(additionalErrors.length, 2);

    await name.focus();
    assert.equal(await requiredName.count(), 0);
    await date.focus();
    await requiredName.waitFor();
    assert.equal(await requiredDate.count(), 0);

    await form.evaluate((element) => {
      element.config = { enableFilterErrorsBeforeTouch: true };
    });
    await serverDate.waitFor({ state: 'hidden' });
    await requiredName.waitFor();
    await name.focus();
    await requiredDate.waitFor();

    await form.evaluate((element) => {
      element.validationMode = 'ValidateAndHide';
    });
    await requiredName.waitFor({ state: 'hidden' });
    await requiredDate.waitFor({ state: 'hidden' });
    await serverName.waitFor();
    await serverDate.waitFor();
    assert.deepEqual(await form.evaluate((element) => element.latestData), {});
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testDemoPreTouchErrors(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-pre-touch-errors?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const required = page.getByText('This field is required.', { exact: true }).filter({
    visible: true,
  });
  const status = page.getByRole('status', { name: 'Schema errors: 7', exact: true });
  await required.first().waitFor();
  await status.waitFor();
  assert.equal(await required.count(), 2);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await settings.getByText('Enable filter errors before touch', { exact: true }).click();
  await settings.getByRole('button', { name: 'Close settings', exact: true }).click();
  await required.first().waitFor({ state: 'hidden' });
  await status.waitFor();
  await page.getByText('A member number is exactly seven digits.', { exact: true }).waitFor();

  await page.getByRole('textbox', { name: 'Legal name', exact: true }).focus();
  assert.equal(await required.count(), 0);
  await page.getByRole('textbox', { name: 'Contact email', exact: true }).focus();
  await required.waitFor();
  await status.waitFor();
  await page.getByRole('tab', { name: /^Field override/ }).click();
  await page.getByRole('textbox', { name: 'Internal code', exact: true }).waitFor();
  await required.nth(1).waitFor({ state: 'hidden' });
  await required.waitFor();
}
