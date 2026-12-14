import assert from 'node:assert/strict';
import { mixedTreeRows } from './mixed-tree.mjs';
import { mountTemplateForm } from './template-composition.mjs';
import { finishComposition, startComposition } from './text.mjs';

export async function startMixedTreeRenameComposition(editor, text) {
  await startComposition(editor, text);
  await editor.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await editor.waitFor({ timeout: 5000 });
  await editor.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
  assert.equal(await editor.inputValue({ timeout: 5000 }), text);
}

export async function testMixedTreeRenameComposition(page, tag) {
  const data = { payload: { customer: { active: true } } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { payload: { type: ['object', 'null'] } },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/payload' },
        { type: 'Button', label: 'Read current data', action: 'read' },
      ],
    },
    data,
  });
  const family = tag.split('-').at(-1);
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const { rows } = mixedTreeRows(tree, family);
  const search = tree.getByRole('textbox', { name: 'Search tree...', exact: true });
  const editor = tree.getByRole('textbox', { name: 'Rename', exact: true });
  const read = form.getByRole('button', { name: 'Read current data' });
  const current = () => form.evaluate((element) => element.latestData);

  async function beginRename(name) {
    await search.fill(name);
    const label = page.getByText(name, { exact: true });
    await rows.filter({ has: label }).getByRole('button', { name: 'Rename', exact: true }).click();
    await editor.waitFor();
  }

  try {
    await form.evaluate((element) => {
      element.addEventListener('handle-action', ({ detail }) => {
        const action = Array.isArray(detail) ? detail[0] : detail;
        element.dataRead = action.context.data;
      });
    });
    await beginRename('customer');
    await startMixedTreeRenameComposition(editor, '顧');
    await read.focus();
    await read.and(page.locator(':focus')).waitFor();
    await read.evaluate(async (button) => {
      button.click();
      await new Promise(requestAnimationFrame);
    });
    assert.equal(await editor.inputValue(), '顧');
    assert.deepEqual(await current(), data);
    assert.equal(await form.evaluate((element) => element.dataRead), undefined);

    await editor.focus();
    await finishComposition(editor, '顧客');
    await editor.dispatchEvent('input', { inputType: 'insertText', data: '顧客' });
    await editor.press('Enter');
    await editor.waitFor({ state: 'hidden' });
    assert.equal(await search.inputValue(), 'customer');
    assert.equal(await tree.getByText('顧客', { exact: true }).count(), 0);
    const renamed = { payload: { 顧客: { active: true } } };
    assert.deepEqual(await current(), renamed);
    await read.click();
    assert.deepEqual(await form.evaluate((element) => element.dataRead), renamed);

    await beginRename('顧客');
    await startComposition(editor, 'obsolete');
    await form.evaluate((element, data) => {
      element.data = data;
    }, data);
    await editor.waitFor({ state: 'hidden' });
    await read.click();
    assert.deepEqual(await form.evaluate((element) => element.dataRead), data);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
