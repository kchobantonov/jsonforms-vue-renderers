import assert from 'node:assert/strict';
import { replaceJson } from './mixed-json.mjs';

export async function testSpecButtonActionsDemo(page, url, tag, webcomponent) {
  await page.goto(
    `${url}#/examples/spec-button-actions?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const tab = (name) => page.getByRole('tab', { name, exact: typeof name === 'string' });
  const busy = (label) => page.locator('button[aria-busy="true"]').filter({ hasText: label });
  const log = (label) =>
    page.waitForEvent('console', {
      predicate: (message) => message.text().startsWith(`[button-actions] ${label}`),
    });
  await tab('Action').waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await button('Unavailable').isDisabled(), true);

  await button('Български').click();
  await tab('Действие').waitFor();
  await button('Изпращане').waitFor();
  await button('English').click();
  await tab('Action').waitFor();

  const slow = button('Submit slowly');
  const slowFinished = log('slow action finished');
  await slow.click();
  await busy('Submit slowly').waitFor();
  await slowFinished;
  await slow.and(page.locator('button:enabled')).waitFor();

  const emptyAction = log('(empty action)');
  await button('Declares neither').click();
  await emptyAction;
  await tab('Script').click();
  if (tag.endsWith('-shadcn')) {
    const warning = button('Declares both');
    assert.equal(
      await warning.evaluate((element) => getComputedStyle(element).backgroundColor),
      'rgb(245, 158, 11)',
    );
  }
  const stringResult = page.waitForEvent('console', {
    predicate: async (message) =>
      message.type() === 'log' &&
      message.args().length === 1 &&
      (await message.args()[0].jsonValue())?.fullName === 'Alex Moreau',
  });
  await button('Log the form data').click();
  await stringResult;
  const submit = log('submit');
  await button('Declares both').click();
  await submit;

  await tab('Config').click();
  const panel = tag.endsWith('-vuetify') ? page.locator('.v-window-item--active') : page;
  await replaceJson(page, panel.locator('.monaco-editor:visible'), '{}');
  await button('Apply Config').click();
  await tab(/^Demo\b/i).click();
  await tab('Script').click();
  assert.equal(await button('Log the form data').isDisabled(), true);

  await tab('TypeScript').click();
  const arrow = log('arrow');
  await button('Arrow function').click();
  assert.deepEqual(await (await arrow).args()[1].jsonValue(), { tier: 'express' });
  const classic = log('classic');
  await button('Classic function').click();
  assert.deepEqual(await (await classic).args()[1].jsonValue(), { tier: 'standard' });
  const asyncFinished = log('async script finished');
  await button('Async function').click();
  await busy('Async function').waitFor();
  await asyncFinished;
}
