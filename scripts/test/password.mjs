import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/password-control/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/password-control/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/password-control/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/password-control/translations.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/password-control/uischema.json' with { type: 'json' };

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
  await field.waitFor();
  assert.equal(await field.getAttribute('type'), 'password');
  const initial = await form.evaluate((el) => ({
    changes: el.passwordChanges,
    result: el.passwordResult,
  }));

  await form.getByRole('button', { name: 'Show password', exact: true }).press('Enter');
  assert.equal(await field.getAttribute('type'), 'text');
  await form.getByRole('button', { name: 'Hide password', exact: true }).press('Space');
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
  await passwordActions.getByRole('button', { name: 'Clear value', exact: true }).click();
  await page.waitForFunction(
    (el) => el.passwordResult?.data.password === undefined,
    await form.elementHandle(),
  );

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
  assert.equal(
    await passwordActions.getByRole('button', { name: 'Clear value', exact: true }).count(),
    0,
  );
  await form.evaluate((el) => {
    el.readonly = false;
  });
  await recovery.evaluate((input) => {
    input.focus();
    input.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true, composed: true }),
    );
    input.value = 'unfinished';
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
    );
  });
  assert.equal(await recovery.inputValue(), 'unfinished');
  assert.equal(
    await form.evaluate((el) => el.passwordResult.data.recoveryPhrase),
    data.recoveryPhrase,
  );
  await recovery.evaluate((input) => {
    input.value = '猫😀';
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true }));
  });
  await page.waitForFunction(
    (el) => el.passwordResult?.data.recoveryPhrase === '猫😀',
    await form.elementHandle(),
  );
  assert.equal(await recovery.getAttribute('type'), 'password');

  await form.getByText('Verification code', { exact: true }).first().click();
  const code = form.getByLabel('Verification code', { exact: true }).and(form.locator('input'));
  const backup = form.getByLabel('Backup code', { exact: true });
  const codeBoxes = form.locator('.jsonforms-password-segment');
  assert.equal(await codeBoxes.count(), 6);
  assert.deepEqual(await codeBoxes.allTextContents(), ['•', '•', '•', '•', '', '']);
  assert.equal(await code.getAttribute('type'), 'password');
  assert.equal(await backup.getAttribute('type'), 'password');
  assert.equal(await backup.evaluate((el) => el.closest('.jsonforms-password-code')), null);
  await code.fill('007');
  await page.waitForFunction(
    (el) => el.passwordResult?.data.verificationCode === '007',
    await form.elementHandle(),
  );
  await code.press('Home');
  await code.press('ArrowRight');
  assert.equal(await code.evaluate((el) => el.selectionStart), 1);
  assert.equal(await codeBoxes.nth(1).getAttribute('data-active'), '');
  await code.fill('001234');
  await page.waitForFunction(
    (el) => el.passwordResult?.data.verificationCode === '001234',
    await form.elementHandle(),
  );

  await form.getByText('Table cells', { exact: true }).click();
  assert.equal(await form.locator('tbody input[type="password"]').count(), 2);
  assert.equal(
    await form.locator('tbody input[type="password"]').first().inputValue(),
    data.serviceAccounts[0].token,
  );
  await form.evaluate((el) => el.remove());
}
