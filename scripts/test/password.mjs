import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/password-control/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/password-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/password-control/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/password-control/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/password-control/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';
import { waitForClearVisibility } from './clear-button.mjs';
import { finishComposition, startComposition } from './text.mjs';

const buttonSelectors = {
  'jsonforms-vue-antdv': '.ant-btn',
  'jsonforms-vue-shadcn': '[data-slot="button"]',
  'jsonforms-vue-vuetify': '.v-btn',
};
const passwordField = (field) =>
  field.locator('xpath=ancestor::div[contains(@class, "jsonforms-password-field")][1]');
const clearButton = (field) =>
  passwordField(field).getByRole('button', { name: 'Clear value', exact: true });

export async function testPasswordExample(page, url, tag, webcomponent) {
  await page.setViewportSize({ width: 420, height: 880 });
  await page.goto(
    `${url}#/examples/spec-password-control?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const field = page.getByLabel(/^Password(?:\s*\*)?$/).and(page.locator('input'));
  const actions = page.locator('.jsonforms-password-actions:visible');
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  const reveal = actions.getByRole('button', { name: 'Show password', exact: true });
  await reveal.and(page.locator(buttonSelectors[tag])).press('Enter');
  assert.equal(await field.getAttribute('type'), 'text');
  assert.equal(await field.inputValue(), data.password);
  const clear = clearButton(field);
  await clear.press('Enter');
  await clear.waitFor({ state: 'detached' });
  assert.equal(await field.inputValue(), '');
}

export async function testPasswordControls(page, tag) {
  await page.evaluate(
    ({ tag, config, data, schema, translations, uischema }) => {
      const form = document.createElement(tag);
      form.data = data;
      form.schema = schema;
      form.uischema = uischema;
      form.config = config;
      form.translations = translations;
      form.passwordChanges = 0;
      form.addEventListener('change', ({ detail }) => {
        [form.passwordResult] = Array.isArray(detail) ? detail : [detail];
        form.passwordChanges++;
      });
      document.body.append(form);
    },
    { tag, config, data, schema, translations, uischema },
  );

  const form = page.locator(tag).last();
  const passwordActions = form.locator('.jsonforms-password-actions');
  const field = form.getByLabel(/^Password(?:\s*\*)?$/).and(form.locator('input'));
  const reveal = (name) => passwordActions.getByRole('button', { name, exact: true });
  await field.waitFor();
  assert.equal(await field.getAttribute('type'), 'password');
  const clear = clearButton(field);
  const show = reveal('Show password');
  await clear.waitFor();
  await waitForClearVisibility(page, clear, false);
  const beforeFocus = await show.boundingBox();
  const initial = await form.evaluate((el) => ({
    changes: el.passwordChanges,
    result: el.passwordResult,
  }));

  await field.focus();
  await waitForClearVisibility(page, clear, true);
  assert.equal((await show.boundingBox()).x, beforeFocus.x);
  if (tag.endsWith('vuetify')) {
    assert.ok(await clear.evaluate((button) => !!button.closest('.v-field__clearable')));
  }
  await show.and(form.locator(buttonSelectors[tag])).click();
  assert.equal(await field.evaluate((input) => input.getRootNode().activeElement === input), true);
  assert.equal(await field.getAttribute('type'), 'text');
  await reveal('Hide password').press('Space');
  assert.equal(await field.getAttribute('type'), 'password');
  assert.deepEqual(
    await form.evaluate((el) => ({
      changes: el.passwordChanges,
      result: el.passwordResult,
    })),
    initial,
  );

  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  const showLocalized = form.getByRole('button', { name: 'Покажи паролата', exact: true });
  await showLocalized.focus();
  await showLocalized.press('Enter');
  await form.getByRole('button', { name: 'Скрий паролата', exact: true }).waitFor();
  await form.evaluate((el) => {
    el.locale = 'en';
  });
  await startComposition(field, 'discard this draft');
  assert.equal(await field.inputValue(), 'discard this draft');
  await clear.press('Enter');
  assert.equal(await field.evaluate((input) => input.getRootNode().activeElement === input), true);
  await page.waitForFunction(
    (el) => el.passwordResult?.data.password === undefined,
    await form.elementHandle(),
  );
  await finishComposition(field, 'late composition');
  assert.equal(await field.inputValue(), '');

  await form.getByText('UI format selection', { exact: true }).click();
  const recovery = form.getByLabel('Recovery phrase', { exact: true });
  assert.equal(await recovery.getAttribute('type'), 'password');
  assert.equal(
    await form.getByLabel('Password hint', { exact: true }).evaluate((input) => input.type),
    'text',
  );
  await form.evaluate((el) => {
    el.readonly = true;
  });
  assert.ok(await recovery.evaluate((input) => input.readOnly || input.disabled));
  assert.equal(await clearButton(recovery).count(), 0);
  await form.evaluate((el) => {
    el.readonly = false;
  });
  await startComposition(recovery, 'unfinished');
  assert.equal(await recovery.inputValue(), 'unfinished');
  assert.equal(
    await form.evaluate((el) => el.passwordResult.data.recoveryPhrase),
    data.recoveryPhrase,
  );
  await finishComposition(recovery, '猫😀');
  await page.waitForFunction(
    (el) => el.passwordResult?.data.recoveryPhrase === '猫😀',
    await form.elementHandle(),
  );
  assert.equal(await recovery.getAttribute('type'), 'password');

  await form.getByText('Verification code', { exact: true }).first().click();
  const code = form.getByLabel('Verification code', { exact: true }).and(form.locator('input'));
  const backup = form.getByLabel('Backup code', { exact: true });
  const codeField = form.locator('.jsonforms-password-field').filter({
    has: page.locator('.jsonforms-password-code'),
  });
  const codeBoxes = form.locator('.jsonforms-password-segment');
  assert.equal(await codeBoxes.count(), 6);
  assert.deepEqual(await codeBoxes.allTextContents(), ['•', '•', '•', '•', '', '']);
  assert.equal(await code.getAttribute('type'), 'password');
  assert.equal(await backup.getAttribute('type'), 'password');
  assert.equal(await backup.evaluate((el) => el.closest('.jsonforms-password-code')), null);
  await codeField
    .getByRole('button', { name: 'Show password', exact: true })
    .and(form.locator(buttonSelectors[tag]))
    .press('Enter');
  assert.deepEqual(await codeBoxes.allTextContents(), [...data.verificationCode, '', '']);
  await codeField.getByRole('button', { name: 'Hide password', exact: true }).press('Enter');
  await code.fill('007');
  await page.waitForFunction(
    (el) => el.passwordResult?.data.verificationCode === '007',
    await form.elementHandle(),
  );
  assert.equal(await code.getAttribute('aria-invalid'), 'true');
  await code.press('Home');
  await code.press('ArrowRight');
  assert.equal(await code.evaluate((el) => el.selectionStart), 1);
  assert.equal(await codeBoxes.nth(1).getAttribute('data-active'), '');
  await code.fill('001234');
  await page.waitForFunction(
    (el) => el.passwordResult?.data.verificationCode === '001234',
    await form.elementHandle(),
  );
  await form.evaluate((el) => {
    el.config = { ...el.config, restrict: false };
  });
  await code.fill('0012345');
  await page.waitForFunction(
    (el) => el.passwordResult?.data.verificationCode === '0012345',
    await form.elementHandle(),
  );
  await codeBoxes.first().waitFor({ state: 'detached' });
  assert.equal(await code.inputValue(), '0012345');
  assert.ok(await code.evaluate((input) => input.getRootNode().activeElement === input));
  assert.equal(await code.evaluate((input) => input.selectionStart), 7);
  await code.press('Backspace');
  await codeBoxes.first().waitFor();
  assert.equal(await code.inputValue(), '001234');
  assert.ok(await code.evaluate((input) => input.getRootNode().activeElement === input));
  assert.equal(await code.evaluate((input) => input.selectionStart), 6);
  assert.notEqual(await code.getAttribute('aria-invalid'), 'true');

  await form.evaluate((el) => {
    el.readonly = true;
  });
  assert.ok(await code.evaluate((input) => input.readOnly || input.disabled));
  assert.equal(await clearButton(code).count(), 0);
  await code.press('Backspace');
  assert.equal(await code.inputValue(), '001234');
  await form.evaluate((el) => {
    el.readonly = false;
  });

  await form.getByText('Table cells', { exact: true }).click();
  assert.equal(await form.locator('tbody input[type="password"]').count(), 2);
  assert.equal(
    await form.locator('tbody input[type="password"]').first().inputValue(),
    data.serviceAccounts[0].token,
  );
  await form.evaluate((el) => el.remove());
  await testDynamicPasswordClear(page, tag);
}

async function testDynamicPasswordClear(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', additionalProperties: { type: 'string', format: 'password' } },
    uischema: { type: 'Control', scope: '#' },
    data: { token: 'original' },
  });
  try {
    const field = form.locator('input[type="password"]');
    await field.waitFor();
    await form.getByRole('button', { name: 'Clear value', exact: true }).press('Enter');
    await page.waitForFunction((el) => el.latestData?.token === '', await form.elementHandle());
    assert.equal(await field.inputValue(), '');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
