import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';
import { finishComposition, startComposition, watchReadAction } from './text.mjs';

const labelSchema = { type: 'string', minLength: 2 };
const childSchema = {
  type: 'object',
  properties: {
    name: { ...labelSchema, allOf: [{ $ref: '#/definitions/nameLimit' }] },
    alias: labelSchema,
    active: { type: 'boolean' },
  },
};
const original = { tree: { name: 'Root', children: [{ name: 'Child', active: true }] } };

export async function testRecursiveRenameComposition(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      definitions: { nameLimit: { maxLength: 5 } },
      properties: {
        tree: {
          type: 'object',
          properties: { name: labelSchema, children: { type: 'array', items: childSchema } },
        },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/tree',
          options: { recursiveTree: { childrenProperty: 'children', labelProperty: 'name' } },
        },
        { type: 'Button', label: 'Read current data', action: 'read' },
      ],
    },
    data: original,
  });
  const nav = form.getByRole('navigation');
  const editor = nav.getByRole('textbox', { name: 'Rename node', exact: true });
  const confirm = nav.getByRole('button', { name: 'Confirm', exact: true });
  const current = () => form.evaluate((element) => element.latestData);
  const node = (name) => page.getByRole('button', { name, exact: true });
  async function rename(name) {
    await nav
      .locator('[data-recursive-node]')
      .filter({ has: node(name) })
      .getByRole('button', { name: 'Rename', exact: true })
      .click();
    await editor.waitFor();
  }

  try {
    const read = await watchReadAction(form);
    await rename('Child');
    await editor.fill('😀abcd');
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), true);
    await read.expectBlocked();
    assert.deepEqual(await current(), original);
    await nav.getByRole('button', { name: 'Child', exact: true }).click();
    assert.equal(await editor.inputValue(), '😀abcd');
    await editor.fill('😀abcde');
    assert.equal(await editor.inputValue(), '😀abcd');
    await startComposition(editor, '仮入力文字列');
    await editor.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
    await editor.evaluate((input) => input.form.requestSubmit());
    await editor.waitFor({ timeout: 5000 });
    assert.equal(await confirm.isDisabled(), true);
    await editor.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
    await read.expectBlocked();
    assert.equal(await editor.inputValue(), '仮入力文字列');
    assert.deepEqual(await current(), original);

    await finishComposition(editor, '確定');
    await editor.dispatchEvent('input', { inputType: 'insertText', data: '確定' });
    await editor.press('Enter');
    await nav.getByRole('button', { name: '確定', exact: true }).waitFor();
    const renamed = { tree: { ...original.tree, children: [{ name: '確定', active: true }] } };
    await read.expectData(renamed);

    await rename('確定');
    await startComposition(editor, '古い下書き');
    await form.evaluate((element, replacement) => {
      element.data = replacement;
    }, original);
    await editor.waitFor({ state: 'hidden' });
    await read.expectData(original);

    await rename('Child');
    await editor.press('Escape');
    await editor.waitFor({ state: 'hidden' });

    await rename('Child');
    await startComposition(editor, '読み取り');
    await form.evaluate((element) => {
      element.readonly = true;
    });
    await editor.waitFor({ state: 'hidden' });
    assert.deepEqual(await current(), original);

    const imported = { tree: { ...original.tree, children: [{ name: 'Imported', active: true }] } };
    await form.evaluate((element, data) => {
      element.readonly = false;
      element.data = data;
    }, imported);
    await rename('Imported');
    assert.equal(await editor.inputValue(), 'Imported');
    await editor.fill('Longer');
    assert.equal(await editor.inputValue(), 'Longer');
    await form.evaluate((element) => {
      element.config = { restrict: false };
    });
    await editor.fill('Unrestricted draft');
    assert.equal(await editor.inputValue(), 'Unrestricted draft');
    await confirm.click();
    await nav.getByRole('alert').getByText('Enter a valid name.').waitFor();
    assert.deepEqual(await current(), imported);
    await read.expectBlocked();
    await editor.press('Escape');
    await read.expectData(imported);

    await rename('Imported');
    await editor.fill('Old draft');
    await form.evaluate((element) => {
      const [control, action] = element.uischema.elements;
      element.uischema = {
        ...element.uischema,
        elements: [
          {
            ...control,
            options: {
              recursiveTree: { ...control.options.recursiveTree, labelProperty: 'alias' },
            },
          },
          action,
        ],
      };
    });
    await editor.waitFor({ state: 'hidden' });
    await read.expectData(imported);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}
