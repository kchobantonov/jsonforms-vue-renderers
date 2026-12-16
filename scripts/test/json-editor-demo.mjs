import assert from 'node:assert/strict';
import { downloadDemoForm } from './form-document.mjs';
import { replaceJson } from './mixed-json.mjs';
import { selectOneOf } from './oneof-select.mjs';

export async function testJsonEditorDemo(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-json-editor?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const demo = page.getByRole('tab', { name: /^Demo\b/ });
  const type = page.locator('[id$="-input-selector"], [id$="-type"]');
  const text = page.getByRole('textbox', { name: 'JSON value', exact: true });
  const panel = tag.endsWith('-vuetify') ? page.locator('.v-window-item--active') : page;
  const editor = panel.locator('.monaco-editor:visible');
  const lines = editor.locator('.view-lines');
  const apply = (label) => page.getByRole('button', { name: `Apply ${label}`, exact: true });
  const paste = async (label, value) => {
    await tab(label).click();
    await replaceJson(page, editor, value || ' ');
    await apply(label).click();
    await demo.click();
  };

  await type.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  await tab('Data').click();
  await lines.waitFor();
  const initial = (await downloadDemoForm(page)).document;
  assert.deepEqual(initial.schema, {});
  assert.equal(Object.hasOwn(initial, 'data'), false);
  await demo.click();

  await selectOneOf(page, type, 'string');
  await text.fill('Committed string');
  await text.press('Tab');
  await tab('Data').click();
  await lines.filter({ hasText: 'Committed' }).waitFor();
  await replaceJson(page, editor, '{"incomplete":');
  await apply('Data').click();
  await page
    .getByText(/SyntaxError|Unable to apply data/)
    .first()
    .waitFor();
  await demo.click();
  assert.equal(await text.inputValue(), 'Committed string');

  await tab('Data').click();
  await page.getByRole('button', { name: 'Reload Data', exact: true }).click();
  await lines.filter({ hasText: /^\s*$/ }).waitFor();
  await demo.click();
  assert.equal(await text.inputValue(), 'Committed string');

  await paste('Data', 'null');
  await text.waitFor({ state: 'hidden' });
  await type.waitFor();
  await tab('Data').click();
  assert.equal((await downloadDemoForm(page)).document.data, null);

  const sample = { name: 'Sample', count: 2, note: null };
  await paste('Data', JSON.stringify(sample));
  const mixedTree = page.locator('[data-mixed-tree-root]');
  await mixedTree.waitFor();
  await paste('Schema', '');
  await mixedTree.waitFor({ state: 'hidden' });
  const inferredName = page.getByRole('textbox', { name: 'Name', exact: true });
  await inferredName.waitFor();
  assert.equal(await inferredName.inputValue(), 'Sample');

  await paste('Schema', '{}');
  await mixedTree.waitFor();
  await paste('Data', '');
  await mixedTree.waitFor({ state: 'hidden' });
  await type.waitFor();
  await tab('Data').click();
  assert.equal(Object.hasOwn((await downloadDemoForm(page)).document, 'data'), false);
}
