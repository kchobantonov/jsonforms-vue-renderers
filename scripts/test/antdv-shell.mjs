import assert from 'node:assert/strict';
import { waitForClearVisibility } from './clear-button.mjs';
import { checkReadOnlySetting, expectDrawerClosed, restoreDemoWorkspace } from './demo-drawers.mjs';
import { testFormDocument } from './form-document.mjs';
import { selectOneOf } from './oneof-select.mjs';

async function testNavigation(page, origin, webcomponent) {
  await page.goto(`${origin}#/?drawer=false&use-webcomponent=${webcomponent}`);
  await page.getByText('More Forms. Less Code.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Open Demo' }).click();
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await page.getByRole('button', { name: 'Show form only' }).click();
  await settings.waitFor({ state: 'hidden' });
  await page.getByRole('tablist').waitFor({ state: 'hidden' });
  await restoreDemoWorkspace(page);

  const open = page.getByRole('button', { name: 'Show navigation' });
  const close = page.getByRole('button', { name: 'Hide navigation' });
  const search = page.getByRole('textbox', { name: 'Search examples' });
  await open.click();
  assert.equal(await close.getAttribute('aria-expanded'), 'true');
  await search.fill('no example with this name');
  await page.getByRole('status').getByText('No examples match your search.').waitFor();
  await selectOneOf(page, page.getByLabel('Example source', { exact: true }), 'All examples');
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
  await expectDrawerClosed(page, drawer, open);

  await open.click();
  await drawer.waitFor();
  await page.locator('.ant-drawer-open .ant-drawer-mask').click({ position: { x: 385, y: 420 } });
  await expectDrawerClosed(page, drawer, open);

  await open.click();
  await drawer.getByRole('button', { name: 'Main', exact: true }).click();
  await drawer.waitFor({ state: 'hidden' });
  assert.ok(await page.locator('.topbar').evaluate((bar) => bar.scrollWidth <= bar.clientWidth));
  await page.setViewportSize(viewport);
}

async function testAntdvSettings(page) {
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
  await checkReadOnlySetting(page, drawer, trigger, readonly, field, before);

  await trigger.click();
  assert.equal(await checkbox('Collapse new array items').isChecked(), false);
  await readonly.uncheck();
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await drawer.waitFor({ state: 'hidden' });
  assert.equal(await field.isEditable(), true);
}

async function testTouchTextClear(browser, origin, webcomponent) {
  const page = await browser.newPage({ hasTouch: true, isMobile: true });
  try {
    await page.goto(
      `${origin}#/examples/spec-string-controls?drawer=false&use-webcomponent=${webcomponent}`,
    );
    assert.ok(await page.evaluate(() => matchMedia('(hover: none)').matches));
    const text = page.getByRole('textbox', { name: /Coordinator name/ });
    await text.waitFor();
    const clear = page
      .locator('[data-jsonforms-clearable]')
      .filter({ has: text })
      .getByRole('button', { name: 'Clear value', exact: true });
    await waitForClearVisibility(page, clear, true);
    await clear.tap();
    await clear.waitFor({ state: 'detached' });
    assert.equal(await text.inputValue(), '');
  } finally {
    await page.close();
  }
}

export async function testAntdvShell(page, origin, tag, webcomponent) {
  await testNavigation(page, origin, webcomponent);
  await testFormDocument(page, origin, webcomponent);
  await testAntdvSettings(page);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await testTouchTextClear(page.context().browser(), origin, webcomponent);
}
