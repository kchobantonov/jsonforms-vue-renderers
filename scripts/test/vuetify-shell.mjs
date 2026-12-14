import assert from 'node:assert/strict';
import { checkReadOnlySetting, expectDrawerClosed } from './demo-drawers.mjs';
import { selectOneOf } from './oneof-select.mjs';
import { replaceJson } from './mixed-json.mjs';
import { testFormDocument } from './form-document.mjs';

async function testNavigation(page, origin, webcomponent) {
  await page.goto(`${origin}#/?drawer=false&use-webcomponent=${webcomponent}`);
  await page.getByText('More Forms. Less Code.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Open an example' }).click();
  await page.getByRole('tablist').waitFor();
  const open = page.getByRole('button', { name: 'Show navigation' });
  const close = page.getByRole('button', { name: 'Hide navigation' });
  await open.click();

  const nav = page.getByRole('navigation', { name: 'Examples', exact: true });
  const search = nav.getByRole('textbox', { name: 'Search examples' });
  await search.fill('not an example title');
  await nav.getByRole('status').waitFor();
  await search.fill('Main');
  await nav.getByText('Main', { exact: true }).click();
  assert.equal(await nav.locator('[aria-current=page]').innerText(), 'Main');
  assert.match(new URL(page.url()).hash, /^#\/examples\/main/);
  assert.equal(await close.getAttribute('aria-expanded'), 'true');
  await close.click();

  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const drawer = page.getByRole('dialog', { name: 'Examples' });
    const mobileSearch = drawer.getByRole('textbox', { name: 'Search examples' });
    await open.click();
    await mobileSearch.and(page.locator(':focus')).waitFor();
    await mobileSearch.press('Escape');
    await expectDrawerClosed(page, drawer, open);

    await open.click();
    await drawer.waitFor();
    await page
      .locator('.v-navigation-drawer__scrim:visible')
      .click({ position: { x: 365, y: 400 } });
    await expectDrawerClosed(page, drawer, open);

    await open.click();
    await drawer.getByText('Main', { exact: true }).click();
    await drawer.waitFor({ state: 'hidden' });
    assert.ok(
      await page
        .locator('.v-app-bar .v-toolbar__content')
        .evaluate((bar) => bar.scrollWidth <= bar.clientWidth),
    );
    await page.getByRole('button', { name: 'Show form only' }).click();
    const restore = page.getByRole('button', { name: 'Show full app' });
    assert.equal(await restore.getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Settings', exact: true }).waitFor({ state: 'hidden' });
    await open.waitFor({ state: 'hidden' });
    await page.getByRole('tablist').waitFor({ state: 'hidden' });
    await restore.click();
    await page.getByRole('tablist').waitFor();
  } finally {
    await page.setViewportSize({ width: 1280, height: 880 });
  }

  await page.getByRole('button', { name: 'JSON Forms Vuetify home' }).click();
  await page.getByText('More Forms. Less Code.', { exact: true }).waitFor();
}

async function testSettings(page, tag, webcomponent) {
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Imported name', exact: true });
  const before = await field.inputValue();
  const trigger = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  const close = drawer.getByRole('button', { name: 'Close settings' });
  await trigger.click();
  await drawer.getByText('Change the demo layout and how the form is rendered.').waitFor();
  await close.and(page.locator(':focus')).waitFor();
  assert.match(await drawer.getAttribute('class'), /v-navigation-drawer--right/);
  await drawer.getByRole('button', { name: 'RTL', exact: true }).click();
  assert.match(await drawer.getAttribute('class'), /v-navigation-drawer--left/);
  await drawer.getByRole('button', { name: 'LTR', exact: true }).click();
  const readonly = drawer.getByRole('checkbox', { name: /^read-only$/i });
  await checkReadOnlySetting(page, drawer, trigger, readonly, field, before);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  await trigger.click();
  await readonly.uncheck();
  await close.click();
  await expectDrawerClosed(page, drawer, trigger);
  assert.ok(await field.isEditable());

  await field.fill('Retained after form-only');
  await field.press('Tab');
  await page.getByRole('button', { name: 'Show form only' }).click();
  assert.equal(await field.inputValue(), 'Retained after form-only');
  await page.getByRole('button', { name: 'Show full app' }).click();
  assert.equal(await field.inputValue(), 'Retained after form-only');
  await page.getByRole('tab', { name: 'Data', exact: true }).click();
  const editor = page.locator('.monaco-editor:visible');
  await editor
    .locator('.view-lines')
    .getByText(/Retained\s+after\s+form-only/)
    .waitFor();

  await replaceJson(page, editor, '{"name":"Unapplied draft"}');
  await page.getByRole('button', { name: 'Show form only' }).click();
  assert.equal(await field.inputValue(), 'Retained after form-only');
  await page.getByRole('button', { name: 'Show full app' }).click();
  await editor
    .locator('.view-lines')
    .getByText(/Unapplied\s+draft/)
    .waitFor();
  await page.getByRole('button', { name: 'Apply Data', exact: true }).click();
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  assert.equal(await field.inputValue(), 'Unapplied draft');

  await page.getByRole('tab', { name: 'Data', exact: true }).click();
  await page.getByRole('button', { name: 'Reload Data', exact: true }).click();
  await editor
    .locator('.view-lines')
    .getByText(/Embedded\s+Ada/)
    .waitFor();
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  assert.equal(await field.inputValue(), 'Unapplied draft');
}

async function testConfigSettings(page) {
  const trigger = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  const close = drawer.getByRole('button', { name: 'Close settings' });
  const option = (name) => drawer.getByRole('checkbox', { name, exact: true });
  const hint = page.getByText('A description from the imported form.', { exact: true });

  // Import and unrelated read-only changes must leave the authored preferences intact.
  await hint.waitFor();
  await trigger.click();
  assert.ok(await option('Collapse new array items').isChecked());
  assert.ok(await option('Show unfocused description').isChecked());
  await option('Collapse new array items').uncheck();
  await close.click();
  await expectDrawerClosed(page, drawer, trigger);
  await hint.waitFor();

  await page.getByRole('tab', { name: 'Config', exact: true }).click();
  await replaceJson(
    page,
    page.locator('.monaco-editor:visible'),
    '{"collapseNewItems":true,"showUnfocusedDescription":false,"initCollapsed":true}',
  );
  await page.getByRole('button', { name: 'Apply Config', exact: true }).click();
  await page.getByRole('tab', { name: 'Demo', exact: true }).click();
  await hint.waitFor({ state: 'hidden' });

  await trigger.click();
  assert.equal(await option('Collapse new array items').isChecked(), false);
  assert.equal(await option('Show unfocused description').isChecked(), false);
  assert.ok(await option('Collapse arrays initially').isChecked());
  await option('Show unfocused description').check();
  await close.click();
  await expectDrawerClosed(page, drawer, trigger);
  await hint.waitFor();
}

async function testFieldVariant(page) {
  const field = page.getByRole('textbox', { name: 'Imported name', exact: true });
  const trigger = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  const selector = drawer.getByRole('combobox', { name: 'Field variant' });
  const variant = (name) =>
    field.locator(`xpath=ancestor::*[contains(@class,"v-field--variant-${name}")]`);

  await variant('outlined').waitFor();
  const value = await field.inputValue();
  await field.evaluate((input) => (input.dataset.variantTest = 'same-input'));
  await trigger.click();

  await selectOneOf(page, selector, 'Filled');
  await variant('filled').waitFor();
  await selectOneOf(page, selector, 'Regular');
  await variant('underlined').waitFor();
  await drawer.getByRole('button', { name: 'Close settings' }).click();
  await expectDrawerClosed(page, drawer, trigger);
  assert.equal(await field.getAttribute('data-variant-test'), 'same-input');
  assert.equal(await field.inputValue(), value);
  assert.equal(await page.evaluate(() => localStorage.getItem('vuetify-example-variant')), '""');
}

async function testWorkspaceSplit(page, origin, webcomponent) {
  await page.evaluate(() => localStorage.setItem('vuetify-example-layout', '"demo-and-data"'));
  await page.goto(
    `${origin}#/examples/main?drawer=false&use-webcomponent=${webcomponent}&active-tab=data`,
  );
  await page.reload();
  const split = page.locator('.example-workspace-split');
  const form = split.locator('.splitpanes__pane').first();
  const data = split.locator('.splitpanes__pane').nth(1);
  const handle = split.getByRole('separator', { name: 'Resize form and data panes', exact: true });
  await data.getByRole('button', { name: 'Reload Data', exact: true }).waitFor();
  await data.getByRole('button', { name: 'Apply Data', exact: true }).waitFor();
  await page.waitForFunction(() => !window.location.hash.includes('active-tab=data'));
  const formBounds = await form.boundingBox();
  const dataBounds = await data.boundingBox();
  assert.ok(formBounds.width > dataBounds.width * 2.5);
  assert.ok(formBounds.x < dataBounds.x);

  assert.equal(await handle.getAttribute('tabindex'), '0');
  assert.equal(await handle.getAttribute('aria-valuenow'), '75');
  await handle.press('Home');
  assert.equal(await handle.getAttribute('aria-valuenow'), '20');
  await handle.press('End');
  assert.equal(await handle.getAttribute('aria-valuenow'), '80');

  const divider = await handle.boundingBox();
  await page.mouse.move(divider.x + divider.width / 2, divider.y + divider.height / 2);
  await page.mouse.down();
  await page.mouse.move(formBounds.x + formBounds.width / 2, divider.y + divider.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  const workspace = await split.elementHandle();
  await page.waitForFunction((root) => {
    const [form, data] = root.querySelectorAll(
      '.jsonforms-vuetify-split-pane-pair > .splitpanes__pane',
    );
    return form.getBoundingClientRect().width < data.getBoundingClientRect().width;
  }, workspace);
  await workspace.dispose();

  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await settings.click();
  await drawer.getByRole('button', { name: 'RTL', exact: true }).click();
  await drawer.getByRole('button', { name: 'Close settings' }).click();
  await expectDrawerClosed(page, drawer, settings);
  assert.ok((await form.boundingBox()).x > (await data.boundingBox()).x);
  const beforeRtlResize = Number(await handle.getAttribute('aria-valuenow'));
  await handle.press('ArrowLeft');
  assert.ok(Number(await handle.getAttribute('aria-valuenow')) > beforeRtlResize);

  await page.setViewportSize({ width: 640, height: 880 });
  await handle.waitFor({ state: 'hidden' });
  const stackedForm = await form.boundingBox();
  const stackedData = await data.boundingBox();
  assert.ok(stackedData.y >= stackedForm.y + stackedForm.height - 1);
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  );
}

export async function testVuetifyShell(page, origin, tag, webcomponent) {
  await page.addInitScript(() => localStorage.setItem('vuetify-example-variant', 'outlined'));
  await testNavigation(page, origin, webcomponent);
  await testFormDocument(page, origin, webcomponent);
  await testSettings(page, tag, webcomponent);
  await testConfigSettings(page);
  await testFieldVariant(page);
  await testWorkspaceSplit(page, origin, webcomponent);
}
