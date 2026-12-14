import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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
