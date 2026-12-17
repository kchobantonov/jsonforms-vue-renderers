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
const nativeOtpBoxes = '.v-otp-input [data-otp-index]';

async function replaceOtp(code, text, native) {
  if (!native) return code.fill(text);
  await code.press('ControlOrMeta+a');
  await code.pressSequentially(text);
}

async function pasteOtp(code, text) {
  await code.evaluate((input, text) => {
    input.select();
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
  }, text);
}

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
  if (tag.endsWith('vuetify')) {
    await page.goto(
      `${url}#/examples/spec-kitchen-sink?drawer=false&use-webcomponent=${webcomponent}`,
    );
    const code = page.locator('.v-otp-input').getByLabel('Verification code', { exact: true });
    await code.waitFor();
    const boxes = page.locator(nativeOtpBoxes);
    assert.equal(await boxes.count(), 6);
    const field = await passwordField(code).boundingBox();
    const first = await boxes.first().boundingBox();
    const last = await boxes.last().boundingBox();
    assert.ok(first.x >= field.x && last.x + last.width <= field.x + field.width);
    assert.ok(first.x >= 0 && last.x + last.width <= page.viewportSize().width);
  }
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
  const codeField = passwordField(code);
  const vuetify = tag.endsWith('vuetify');
  const codeBoxes = codeField.locator(`.jsonforms-password-segment, ${nativeOtpBoxes}`);
  if (vuetify) assert.equal(await codeField.locator(nativeOtpBoxes).count(), 6);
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
  await replaceOtp(code, '007', vuetify);
  await page
    .waitForFunction(
      (el) => el.passwordResult?.data.verificationCode === '007',
      await form.elementHandle(),
      { timeout: 5000 },
    )
    .catch(async (error) => {
      const stored = await form.evaluate((el) => el.passwordResult?.data.verificationCode);
      throw new Error(`OTP showed ${await code.inputValue()} and committed ${stored}`, {
        cause: error,
      });
    });
  await code.and(form.locator('[aria-invalid="true"]')).waitFor({ timeout: 5000 });
  if (vuetify) await codeBoxes.first().click();
  else await code.press('Home');
  await code.press('ArrowRight');
  assert.equal(await code.evaluate((el) => el.selectionStart), 1);
  if (vuetify) assert.match(await codeBoxes.nth(1).getAttribute('class'), /v-field--focused/);
  else assert.equal(await codeBoxes.nth(1).getAttribute('data-active'), '');
  await replaceOtp(code, '001234', vuetify);
  await page.waitForFunction(
    (el) => el.passwordResult?.data.verificationCode === '001234',
    await form.elementHandle(),
  );
  if (vuetify) {
    await clearButton(code).press('Enter');
    assert.ok(await code.evaluate((input) => input.getRootNode().activeElement === input));
    await pasteOtp(code, ' 0012 ');
    await page.waitForFunction(
      (el) => el.passwordResult?.data.verificationCode === ' 0012 ',
      await form.elementHandle(),
    );
    await replaceOtp(code, '001234', vuetify);
  }
  await form.evaluate((el) => {
    el.config = { ...el.config, restrict: false };
  });
  if (vuetify) await pasteOtp(code, '0012345');
  else await code.fill('0012345');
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
  assert.equal(await code.evaluate((input) => input.selectionEnd), 6);
  if (vuetify) assert.match(await codeBoxes.last().getAttribute('class'), /v-field--focused/);
  else assert.equal(await code.evaluate((input) => input.selectionStart), 6);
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
