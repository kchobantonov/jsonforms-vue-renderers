import assert from 'node:assert/strict';
import { testFormDocument } from './form-document.mjs';

async function testNavigation(page, origin, webcomponent) {
  await page.goto(`${origin}#/?drawer=false&use-webcomponent=${webcomponent}`);
  await page.getByText('More Forms. Less Code.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Open Demo' }).click();
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await page.getByRole('button', { name: 'Show form only' }).click();
  await settings.waitFor({ state: 'hidden' });
  await page.getByRole('tablist').waitFor({ state: 'hidden' });
  const restore = page.getByRole('button', { name: 'Show full app' });
  assert.equal(await restore.getAttribute('aria-pressed'), 'true');
  await restore.click();

  const open = page.getByRole('button', { name: 'Show navigation' });
  const close = page.getByRole('button', { name: 'Hide navigation' });
  const search = page.getByRole('textbox', { name: 'Search examples' });
  await open.click();
  assert.equal(await close.getAttribute('aria-expanded'), 'true');
  await search.fill('no example with this name');
  await page.getByRole('status').getByText('No examples match your search.').waitFor();
  await search.fill('Main');
  const examples = page.getByRole('navigation', { name: 'Examples' });
  assert.equal(
    await examples.getByRole('button', { name: 'Main', exact: true }).getAttribute('aria-current'),
    'page',
  );
  await close.click();

  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  const drawer = page.getByRole('dialog', { name: 'Examples' });
  await open.click();
  await drawer.getByRole('textbox', { name: 'Search examples' }).press('Escape');
  await drawer.waitFor({ state: 'hidden' });
  await open.and(page.locator(':focus')).waitFor();

  await open.click();
  await drawer.waitFor();
  await page.locator('.ant-drawer-open .ant-drawer-mask').click({ position: { x: 385, y: 420 } });
  await drawer.waitFor({ state: 'hidden' });
  await open.and(page.locator(':focus')).waitFor();

  await open.click();
  await drawer.getByRole('button', { name: 'Main', exact: true }).click();
  await drawer.waitFor({ state: 'hidden' });
  assert.ok(await page.locator('.topbar').evaluate((bar) => bar.scrollWidth <= bar.clientWidth));
  await page.setViewportSize(viewport);
}

export async function testAntdvSettings(page) {
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Imported name' });
  const before = await field.inputValue();
  const trigger = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await trigger.click();
  await drawer.getByText('Change the demo layout and how the form is rendered.').waitFor();
  assert.ok(await drawer.evaluate((element) => element.closest('.ant-drawer-right') !== null));
  const checkbox = (name) => drawer.getByRole('checkbox', { name, exact: true });
  assert.ok(await checkbox('Collapse new array items').isChecked());
  await checkbox('Collapse new array items').uncheck();
  for (const name of [
    'Hide array summary validation',
    'Collapse arrays initially',
    'Hide array item avatar',
  ]) {
    await checkbox(name).check();
  }

  const direction = drawer.getByRole('switch', { name: 'RTL direction' });
  await direction.click();
  assert.equal(await page.locator('.app-shell').getAttribute('dir'), 'rtl');
  assert.ok(await drawer.evaluate((element) => element.closest('.ant-drawer-left') !== null));
  await drawer.getByRole('switch', { name: 'RTL direction' }).click();

  const readonly = checkbox('Read-only');
  await readonly.check();
  await readonly.press('Escape');
  await drawer.waitFor({ state: 'hidden' });
  await trigger.and(page.locator(':focus')).waitFor();
  assert.equal(await field.isEditable(), false);
  assert.equal(await field.inputValue(), before);

  await trigger.click();
  assert.equal(await checkbox('Collapse new array items').isChecked(), false);
  await readonly.uncheck();
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await drawer.waitFor({ state: 'hidden' });
  assert.equal(await field.isEditable(), true);
}

export async function testAntdvShell(page, origin, tag, webcomponent) {
  await testNavigation(page, origin, webcomponent);
  await testFormDocument(page, origin, webcomponent);
  await testAntdvSettings(page);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}
