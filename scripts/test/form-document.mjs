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

export async function downloadDemoForm(page) {
  const exportButton = page.getByRole('button', { name: 'Export form', exact: true });
  const [download] = await Promise.all([page.waitForEvent('download'), exportButton.click()]);
  return {
    filename: download.suggestedFilename(),
    document: JSON.parse(await readFile(await download.path(), 'utf8')),
  };
}

export async function testFormDocument(page, url, webcomponent) {
  await page.goto(`${url}#/examples/main?drawer=false&use-webcomponent=${webcomponent}`);
  await importDemoForm(page, 'fixture.form.json', form);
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
  const exported = await downloadDemoForm(page);
  assert.equal(exported.filename, 'imported-form.form.json');
  assert.deepEqual(exported.document, form);
}

export async function importDemoForm(page, name, form) {
  const importButton = page.getByRole('button', { name: 'Import form', exact: true });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), importButton.click()]);
  await chooser.setFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(form)),
  });
}

function workspaceEditor(page, title) {
  return page
    .locator('.editor-panel, .v-card')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    .last()
    .locator('.monaco-editor');
}

export async function testRegistryEditor(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-editor-details?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const registry = workspaceEditor(page, 'UI Schemas');
  const apply = page.getByRole('button', { name: 'Apply UI Schemas', exact: true });
  const details = page.getByRole('button', { name: 'Edit details', exact: true });
  async function expectRegisteredDetail(label) {
    await tab('Demo').click();
    await details.click();
    const dialog = page.getByRole('dialog');
    const field = dialog.getByRole('textbox', { name: label, exact: true });
    await field.waitFor();
    assert.equal(await field.inputValue(), 'Ada');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
  }
  const original = 'Registered name';
  const updated = 'Applied registry name';
  await expectRegisteredDetail(original);
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);

  for (const [draft, message] of [
    [
      '{"uischema":{"type":"Control","scope":"#/properties/name"}}',
      'The UI Schemas editor expects a JSON array.',
    ],
    ['[{"match":{"rank":10}}]', 'UI Schemas entry 1 must contain a UI schema with a type.'],
  ]) {
    await tab('UI Schemas').click();
    await replaceJson(page, registry, draft);
    await apply.click();
    await page.getByText(message, { exact: false }).waitFor();
    await expectRegisteredDetail(original);
  }

  await tab('UI Schemas').click();
  await replaceJson(
    page,
    registry,
    JSON.stringify([
      {
        match: { rank: 10, schemaPointer: '/properties/name', exists: true },
        uischema: {
          type: 'Control',
          scope: '#/properties/name',
          label: updated,
          i18n: 'registryDraft.name',
        },
      },
    ]),
  );
  await apply.click();
  await expectRegisteredDetail(updated);

  await tab('UI Schemas').click();
  await page.getByRole('button', { name: 'Reload UI Schemas', exact: true }).click();
  await expectRegisteredDetail(updated);
  await tab('UI Schemas').click();
  await apply.click();
  await expectRegisteredDetail(original);
}

export async function testSchemaEditorDrafts(page, origin, tag, webcomponent) {
  await page.goto(`${origin}#/examples/main?drawer=false&use-webcomponent=${webcomponent}`);
  await importDemoForm(page, 'schema-editor.form.json', form);
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const demo = page.getByRole('tab', { name: /^Demo(?:\s|$)/ });
  const field = (name) => page.getByRole('textbox', { name, exact: true });
  const original = field('Imported name');
  const errors = page.getByRole('status', { name: /^Schema errors: [1-9]/ });
  const apply = (name) => page.getByRole('button', { name: `Apply ${name}`, exact: true });
  const reload = (name) => page.getByRole('button', { name: `Reload ${name}`, exact: true });
  async function applyDraft(name, draft) {
    await tab(name).click();
    await replaceJson(page, workspaceEditor(page, name), draft);
    await apply(name).click();
  }

  await original.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  for (const [name, draft, message] of [
    ['Schema', '[]', 'The Schema editor expects a JSON Schema object or boolean.'],
    ['UI Schema', '{}', 'The UI Schema editor expects a UI schema with a type.'],
  ]) {
    await applyDraft(name, draft);
    await page.getByText(message, { exact: false }).waitFor();
    await demo.click();
    assert.equal(await original.inputValue(), form.data.name);
    assert.equal(await errors.count(), 0);
  }

  await applyDraft('Schema', 'false');
  await demo.click();
  await errors.waitFor();
  await tab('Schema').click();
  await reload('Schema').click();
  await demo.click();
  await errors.waitFor();
  await tab('Schema').click();
  await apply('Schema').click();
  await demo.click();
  await errors.waitFor({ state: 'hidden' });
  assert.equal(await original.inputValue(), form.data.name);

  const label = 'Applied name layout';
  await applyDraft('UI Schema', JSON.stringify({ ...form.uischema, label }));
  await demo.click();
  assert.equal(await field(label).inputValue(), form.data.name);
  await tab('UI Schema').click();
  await reload('UI Schema').click();
  await demo.click();
  assert.equal(await field(label).inputValue(), form.data.name);
  await tab('UI Schema').click();
  await apply('UI Schema').click();
  await demo.click();
  assert.equal(await original.inputValue(), form.data.name);
}

export async function testImportedConfigSettings(page) {
  const trigger = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  const close = drawer.getByRole('button', { name: 'Close settings' });
  const option = (name) => drawer.getByRole('checkbox', { name, exact: true });
  const hint = page.getByText('A description from the imported form.', { exact: true });
  async function expectInitiallyCollapsed(expected) {
    await trigger.click();
    assert.equal(await option('Collapse arrays initially').isChecked(), expected);
    await close.click();
    await expectDrawerClosed(page, drawer, trigger);
  }

  // Import and unrelated read-only changes must leave the authored preferences intact.
  await hint.waitFor();
  await trigger.click();
  assert.ok(await option('Collapse new array items').isChecked());
  assert.ok(await option('Show unfocused description').isChecked());
  await option('Collapse new array items').uncheck();
  await close.click();
  await expectDrawerClosed(page, drawer, trigger);
  await hint.waitFor();

  const config = page.getByRole('tab', { name: 'Config', exact: true });
  const demo = page.getByRole('tab', { name: 'Demo', exact: true });
  const editor = workspaceEditor(page, 'Config');
  const apply = page.getByRole('button', { name: 'Apply Config', exact: true });
  await config.click();
  await replaceJson(
    page,
    editor,
    '{"collapseNewItems":true,"showUnfocusedDescription":false,"initCollapsed":true}',
  );
  await apply.click();
  await demo.click();
  await hint.waitFor({ state: 'hidden' });

  await trigger.click();
  assert.equal(await option('Collapse new array items').isChecked(), false);
  assert.equal(await option('Show unfocused description').isChecked(), false);
  assert.ok(await option('Collapse arrays initially').isChecked());
  await option('Show unfocused description').check();
  await close.click();
  await expectDrawerClosed(page, drawer, trigger);
  await hint.waitFor();

  await config.click();
  await replaceJson(page, editor, '[]');
  await apply.click();
  await page.getByText('The config editor expects a JSON object.', { exact: false }).waitFor();
  await expectInitiallyCollapsed(true);
  await page.getByRole('button', { name: 'Reload Config', exact: true }).click();
  await editor
    .locator('.view-lines')
    .getByText(/showUnfocusedDescription/)
    .waitFor();
  await expectInitiallyCollapsed(true);
  await apply.click();
  await expectInitiallyCollapsed(false);
  await demo.click();
  assert.equal(
    await page.getByRole('textbox', { name: 'Imported name', exact: true }).inputValue(),
    form.data.name,
  );
}

export async function testAppliedTranslations(page, tag) {
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const editor = workspaceEditor(page, 'Internationalization');
  await tab('Internationalization').click();
  await replaceJson(page, editor, '{"de":{"name.label":"Bearbeiteter Name"}}');
  await page.getByRole('button', { name: 'Apply Internationalization', exact: true }).click();
  await tab('Demo').click();

  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Settings' });
  await settings.click();
  await selectDemoLocale(page, drawer, tag, 'de', 'German (de)');
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await expectDrawerClosed(page, drawer, settings);
  const translated = page.getByRole('textbox', { name: 'Bearbeiteter Name', exact: true });
  assert.equal(await translated.inputValue(), form.data.name);
  await tab('Internationalization').click();
  await replaceJson(page, editor, 'null');
  await page.getByRole('button', { name: 'Apply Internationalization', exact: true }).click();
  await page
    .getByText('The internationalization editor expects a JSON object.', { exact: false })
    .waitFor();
  await tab('Demo').click();
  assert.equal(await translated.inputValue(), form.data.name);

  await settings.click();
  await selectDemoLocale(page, drawer, tag, 'en', 'English (en)');
  await drawer.getByRole('button', { name: 'Close settings', exact: true }).click();
  await expectDrawerClosed(page, drawer, settings);
}

async function selectDemoLocale(page, drawer, tag, value, label) {
  const locale = drawer.getByLabel('Locale', { exact: true });
  if (tag.endsWith('-antdv')) await selectOneOf(page, locale, label);
  else if (tag.endsWith('-vuetify')) {
    await drawer.getByRole('combobox', { name: 'Locale', exact: true }).press('Enter');
    await page.getByRole('option', { name: label, exact: true }).click();
  } else await locale.selectOption(value);
}
