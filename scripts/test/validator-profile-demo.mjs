import assert from 'node:assert/strict';
import { downloadDemoForm } from './form-document.mjs';
import { setDemoLocale } from './demo-drawers.mjs';
import { mountTemplateForm } from './template-composition.mjs';

export async function testTransformedConst(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { code: { type: 'string', const: 'AB', transform: ['trim', 'toUpperCase'] } },
    },
    uischema: { type: 'Control', scope: '#/properties/code', label: 'Validated code' },
    data: { code: ' ab ' },
  });
  const host = await form.elementHandle();
  const field = form.getByRole('combobox', { name: 'Validated code', exact: true });
  const replace = (code) =>
    form.evaluate((el, code) => {
      el.data = { code };
    }, code);
  const expectValidation = (code, valid) =>
    page.waitForFunction(
      ([el, code, valid]) => el.latestData?.code === code && el.latestValidity?.valid === valid,
      [host, code, valid],
    );
  try {
    await expectValidation('AB', true);
    await field.waitFor();
    await replace(' cd ');
    await expectValidation('CD', false);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors.map(({ keyword }) => keyword)), [
      'const',
    ]);
    await replace(' ab ');
    await expectValidation('AB', true);
  } finally {
    await host.dispose();
    await form.evaluate((el) => el.remove());
  }
}

export async function testValidatorProfileDemo(page, origin, tag, webcomponent) {
  const started = Date.now();
  await page.goto(
    `${origin}?ref=AB-1234&campaign=spring#/examples/spec-validator-profile?source=email&drawer=false&use-webcomponent=${webcomponent}`,
  );
  await page.getByText(/^must NOT (be shorter than|have fewer than) 3 characters$/).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  await page.getByRole('tab', { name: /^transform/ }).click();
  const code = page.getByRole('textbox', { name: 'Code (trimmed, upper-cased)' });
  assert.equal(await code.inputValue(), 'AB-12');
  await code.fill('  cd-34  ');
  await code.press('Tab');
  const field = await code.elementHandle();
  try {
    await page.waitForFunction((input) => input.value === 'CD-34', field);
  } finally {
    await field.dispose();
  }

  await page.getByRole('tab', { name: 'Data', exact: true }).click();
  const { document: exported } = await downloadDemoForm(page);
  assert.deepEqual(exported.data.tidy, {
    code: 'CD-34',
    town: 'North Harbour',
    note: 'Please seat us together',
    level: 'Intermediate',
  });
  assert.deepEqual(exported.data.request, { ref: 'AB-1234', campaign: 'spring', source: 'email' });
  assert.deepEqual(exported.data.computed, { greeting: 'Welcome, student.' });
  const { requestedAt } = exported.data.defaults;
  assert.ok(Date.parse(requestedAt) >= started && Date.parse(requestedAt) <= Date.now());
  const local = await page.evaluate((timestamp) => {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    date.setDate(date.getDate() + 14);
    const pad = (number) => String(number).padStart(2, '0');
    return {
      year,
      closesOn: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    };
  }, requestedAt);
  assert.deepEqual(exported.data.defaults, {
    currency: 'EUR',
    confirmed: false,
    opensOn: requestedAt.slice(0, 10),
    closesOn: local.closesOn,
    requestedAt,
    year: local.year,
  });

  await page.getByRole('tab', { name: /^Demo/ }).click();
  await checkEditableQueryDefault(page, exported.data.request);
  await page.getByRole('tab', { name: /^Messages in the schema/ }).click();
  const literal = page.getByText('A postcode is four digits, like 1010.', { exact: true });
  await page.getByText('Please choose a nickname.', { exact: true }).waitFor();
  await page.getByText('Enrolment is open from 16.', { exact: true }).waitFor();
  await literal.waitFor();

  await setDemoLocale(page, tag, 'bg', 'Bulgarian (bg)');
  await page.getByText('Моля, изберете псевдоним.', { exact: true }).waitFor();
  await page.getByText('Записването е от 16 години.', { exact: true }).waitFor();
  await literal.waitFor();
  await page.getByRole('tab', { name: /^Грешки/ }).click();
  await page.getByText('не трябва да бъде по-късо от 3 символа', { exact: true }).waitFor();
  await page.getByRole('tab', { name: 'Data', exact: true }).click();
  assert.deepEqual((await downloadDemoForm(page)).document.data, exported.data);
  await setDemoLocale(page, tag, 'en', 'English (en)');
}

async function checkEditableQueryDefault(page, initialRequest) {
  await page.getByRole('tab', { name: /^Defaults/ }).click();
  const source = page.getByRole('textbox', { name: /^source$/i });
  assert.equal(await source.inputValue(), initialRequest.source);
  await source.fill('manual');
  await source.press('Tab');
  const { document } = await downloadDemoForm(page);
  assert.deepEqual(document.data.request, { ...initialRequest, source: 'manual' });

  await source.fill('');
  await source.press('Tab');
  const field = await source.elementHandle();
  try {
    await page.waitForFunction(
      ([input, original]) => input.value === original,
      [field, initialRequest.source],
    );
  } finally {
    await field.dispose();
  }
}
