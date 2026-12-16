import assert from 'node:assert/strict';
import data from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/schema.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/draft-07-metaschema/translations.json' with { type: 'json' };
import { setDemoLocale } from './demo-drawers.mjs';
import { downloadDemoForm } from './form-document.mjs';
import { replaceJson } from './mixed-json.mjs';

export async function testDraft07MetaschemaDemo(page, origin, tag, webcomponent) {
  await page.goto(
    `${origin}#/examples/spec-draft-07-metaschema?drawer=false&use-webcomponent=${webcomponent}`,
  );
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const demo = page.getByRole('tab', { name: /^Demo\b/ });
  const panel = tag.endsWith('-vuetify') ? page.locator('.v-window-item--active') : page;
  const editor = panel.locator('.monaco-editor:visible');
  const tree = page.locator('[data-mixed-tree-root]');
  const errors = page.getByRole('status', { name: /^Schema errors:/ });
  const applyData = async (value) => {
    await tab('Data').click();
    await replaceJson(page, editor, JSON.stringify(value));
    await page.getByRole('button', { name: 'Apply Data', exact: true }).click();
    await demo.click();
  };

  await tree.waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  assert.equal(await page.getByText('No applicable renderer found.').count(), 0);
  await page.getByPlaceholder('Search tree...').fill('quantity');
  const quantity = page.getByRole('treeitem', { name: 'quantity', exact: true });
  await quantity.waitFor();
  await quantity.click();
  const detail = page.locator(`.jsonforms-${tag.split('-').at(-1)}-mixed-detail-pane`);
  const title = detail.getByRole('textbox', { name: 'Title', exact: true });
  await title.fill('Stock quantity');
  await title.press('Tab');
  await errors.waitFor({ state: 'hidden' });
  const { document } = await downloadDemoForm(page);
  assert.deepEqual(document.schema, schema);
  assert.equal(document.data.properties.quantity.title, 'Stock quantity');

  const invalid = structuredClone(data);
  invalid.properties.quantity.minimum = 'not a number';
  await applyData(invalid);
  await errors.waitFor();
  assert.equal(
    (await downloadDemoForm(page)).document.data.properties.quantity.minimum,
    'not a number',
  );

  await applyData(false);
  await tree.waitFor({ state: 'hidden' });
  await errors.waitFor({ state: 'hidden' });
  assert.equal((await downloadDemoForm(page)).document.data, false);

  await setDemoLocale(page, tag, 'bg', 'Bulgarian (bg)');
  await page.getByText(translations.bg['specDraft07Metaschema.ui.elements.0.text']).waitFor();
  await setDemoLocale(page, tag, 'en', 'English (en)');
}
