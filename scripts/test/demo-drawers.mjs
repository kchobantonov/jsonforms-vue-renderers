import assert from 'node:assert/strict';
import { selectOneOf } from './oneof-select.mjs';

export async function setDemoLocale(page, tag, locale, label) {
  await selectDemoSetting(page, tag, 'Locale', locale, label);
}

export async function selectDemoSetting(page, tag, name, value, label) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const selector = settings.getByLabel(name, { exact: true });
  if (tag.endsWith('shadcn')) await selector.selectOption(value);
  else await selectOneOf(page, selector, label);
  await settings.getByRole('button', { name: 'Close settings', exact: true }).click();
}

export async function expectDrawerClosed(page, drawer, trigger) {
  await drawer.waitFor({ state: 'hidden' });
  await trigger.and(page.locator(':focus')).waitFor();
}

export async function checkReadOnlySetting(page, drawer, trigger, readonly, field, value) {
  await readonly.check();
  await readonly.press('Escape');
  await expectDrawerClosed(page, drawer, trigger);
  assert.equal(await field.isEditable(), false);
  assert.equal(await field.inputValue(), value);
}

export async function restoreDemoWorkspace(page) {
  const restore = page.getByRole('button', { name: 'Show full app' });
  assert.equal(await restore.getAttribute('aria-pressed'), 'true');
  await restore.click();
}
