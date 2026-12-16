import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testMixedTreeBreadcrumbs(page, tag) {
  const url = page.url();
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        payload: {
          type: ['array', 'null'],
          items: {
            type: 'object',
            properties: { 'a.b': { type: 'string' } },
          },
        },
      },
    },
    uischema: { type: 'Control', scope: '#/properties/payload', label: false },
    data: { payload: [{ 'a.b': 'Retained value' }] },
  });
  try {
    const tree = form.getByRole('region', { name: 'Value structure', exact: true });
    const detail = form.getByRole('region', { name: 'Selected value', exact: true });
    const path = detail.getByRole('navigation', { name: 'Value path', exact: true });
    const current = path.locator('[aria-current="page"]');
    const rootIcon = current.getByRole('img', { name: 'array type' });
    await rootIcon.waitFor();
    const treeRoot = tree.locator('[data-mixed-tree-root]');
    await treeRoot.getByRole('img', { name: 'array type' }).waitFor();
    assert.equal(await treeRoot.getByText('[]', { exact: true }).count(), 0);
    await treeRoot.getByRole('button', { name: 'Show primitive values' }).waitFor();
    assert.equal(await path.getByRole('link').count(), 0);
    assert.equal(await current.getByText('[]', { exact: true }).count(), 0);

    await tree.getByPlaceholder('Search tree...').fill('a.b');
    await tree.getByRole('button', { name: 'Show primitive values' }).press('Space');
    await tree.getByText('a.b', { exact: true }).click();
    const textbox = detail.getByRole('textbox');
    await textbox.waitFor();
    const selector = detail.getByRole('combobox', { name: 'Value type', exact: true });
    await selector.waitFor();
    const type = detail.locator('.jsonforms-mixed-fixed-type');
    await type.getByText('string', { exact: true }).filter({ visible: true }).first().waitFor();
    assert.equal(await textbox.inputValue(), 'Retained value');
    assert.equal(await current.textContent(), 'a.b');
    assert.equal(await current.getByRole('img').count(), 0);
    assert.equal(await current.getByRole('link').count(), 0);
    assert.notEqual(
      await current.evaluate((element) => getComputedStyle(element).cursor),
      'pointer',
    );

    const item = path.getByRole('link', { name: 'Item 0', exact: true });
    await item.waitFor();
    assert.equal(await item.getByRole('img').count(), 0);
    await item.press('Enter');
    await current.filter({ hasText: /^Item 0$/ }).waitFor();
    await type.getByText('object', { exact: true }).filter({ visible: true }).first().waitFor();

    const root = path.getByRole('link', { name: 'Root', exact: true });
    await root.press('Enter');
    await rootIcon.waitFor();
    assert.equal(await path.getByRole('link').count(), 0);
    assert.equal(await selector.count(), 0);
    assert.equal(page.url(), url);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
