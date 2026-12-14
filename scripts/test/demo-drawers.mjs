import assert from 'node:assert/strict';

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
