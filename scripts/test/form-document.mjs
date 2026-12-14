import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expectDrawerClosed } from './demo-drawers.mjs';
import { replaceJson } from './mixed-json.mjs';
import { selectOneOf } from './oneof-select.mjs';

const form = {
  schema: {
    type: 'object',
    properties: { name: { type: 'string', description: 'A description from the imported form.' } },
  },
  uischema: { type: 'Control', scope: '#/properties/name', label: 'Imported name' },
  uischemas: [{ uischema: { type: 'VerticalLayout', name: 'details', elements: [] } }],
  data: { name: 'Embedded Ada' },
  i18n: { en: { title: 'Imported title' } },
  config: { showUnfocusedDescription: true, collapseNewItems: true },
};

export async function testFormDocument(page, url, webcomponent) {
  await page.goto(`${url}#/examples/main?drawer=false&use-webcomponent=${webcomponent}`);
  const importButton = page.getByRole('button', { name: 'Import form', exact: true });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), importButton.click()]);
  await chooser.setFiles({
    name: 'fixture.form.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(form)),
  });
  const input = page.getByRole('textbox', { name: 'Imported name', exact: true });
  await input.waitFor();
  assert.equal(await input.inputValue(), form.data.name);
  const tabs = ['Schema', 'UI Schema', 'UI Schemas', 'Internationalization', 'Config', 'Data'];
  for (const name of tabs) {
    await page
      .getByRole('tab', { name, exact: true })
      .or(page.getByRole('button', { name, exact: true }))
      .click();
  }
  const exportButton = page.getByRole('button', { name: 'Export form', exact: true });
  const [download] = await Promise.all([page.waitForEvent('download'), exportButton.click()]);
  assert.equal(download.suggestedFilename(), 'imported-form.form.json');
  assert.deepEqual(JSON.parse(await readFile(await download.path(), 'utf8')), form);
}

export async function testImportedConfigSettings(page) {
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

export async function testAppliedTranslations(page, tag) {
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  await tab('Internationalization').click();
  await replaceJson(
    page,
    page.locator('.monaco-editor:visible'),
    '{"de":{"name.label":"Bearbeiteter Name"}}',
  );
  await page.getByRole('button', { name: 'Apply Internationalization', exact: true }).click();
  await tab('Demo').click();

  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await settings.click();
  const locale = drawer.getByLabel('Locale', { exact: true });
  if (tag.endsWith('-antdv')) await selectOneOf(page, locale, 'German (de)');
  else await locale.selectOption('de');
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await expectDrawerClosed(page, drawer, settings);
  const translated = page.getByRole('textbox', { name: 'Bearbeiteter Name', exact: true });
  assert.equal(await translated.inputValue(), form.data.name);

  await settings.click();
  if (tag.endsWith('-antdv')) await selectOneOf(page, locale, 'English (en)');
  else await locale.selectOption('en');
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await expectDrawerClosed(page, drawer, settings);
}
