import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

export async function testRecursiveLiteralMembers(page, tag) {
  const node = {
    type: 'object',
    properties: {
      'display.name': { type: 'string', minLength: 2 },
      'child.list': { type: 'array', items: { $ref: '#/definitions/node' } },
    },
  };
  const child = { 'display.name': 'Literal child', display: { name: 'Nested name' } };
  const neighbor = { list: [{ 'display.name': 'Nested child' }] };
  const data = {
    'display.name': 'Root',
    'child.list': [child],
    child: neighbor,
  };
  const form = await mountTemplateForm(page, tag, {
    schema: { ...node, definitions: { node } },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        recursiveTree: {
          childrenProperty: 'child.list',
          labelProperty: 'display.name',
          detail: {
            type: 'VerticalLayout',
            elements: [
              { type: 'Control', scope: '#/properties/display.name', label: 'Node name' },
              { type: 'Control', scope: '#/properties/child.list', label: 'Children' },
            ],
          },
        },
      },
    },
    data,
  });
  const nav = form.getByRole('navigation');
  const detail = form.locator('.jsonforms-recursive-detail');
  const current = () => form.evaluate((el) => el.latestData);
  try {
    await detail.getByRole('button', { name: 'Literal child', exact: true }).click();
    const name = detail.getByRole('textbox', { name: 'Node name', exact: true });
    assert.equal(await name.inputValue(), 'Literal child');
    await name.fill('x');
    await name.press('Tab');
    await nav
      .locator('[data-recursive-node]')
      .filter({ has: page.getByRole('button', { name: 'x', exact: true }) })
      .locator('[data-container-validation]')
      .waitFor();
    await name.fill('Edited child');
    await name.press('Tab');
    const row = nav.locator('[data-recursive-node]').filter({
      has: page.getByRole('button', { name: 'Edited child', exact: true }),
    });
    await row.getByRole('button', { name: 'Rename', exact: true }).click();
    const rename = nav.getByRole('textbox', { name: 'Rename node', exact: true });
    await rename.fill('Renamed child');
    await rename.press('Enter');
    await nav.getByRole('button', { name: 'Renamed child', exact: true }).waitFor();
    assert.deepEqual(await current(), {
      ...data,
      'child.list': [{ ...child, 'display.name': 'Renamed child' }],
    });
    const remove = nav.getByRole('button', { name: 'Delete', exact: true });
    const prompt = form.getByRole('dialog', { name: 'Delete this value?', exact: true });
    await remove.click();
    assert.notEqual(await prompt.evaluate((element) => element.tagName), 'DIALOG');
    await prompt.getByRole('button', { name: 'Cancel', exact: true }).click();
    await prompt.waitFor({ state: 'hidden' });
    await remove.and(page.locator(':focus')).waitFor();
    assert.equal(await name.inputValue(), 'Renamed child');
    await remove.click();
    await prompt.getByRole('button', { name: 'Confirm', exact: true }).click();
    await nav
      .getByRole('button', { name: 'Renamed child', exact: true })
      .waitFor({ state: 'hidden' });
    assert.deepEqual(await current(), { ...data, 'child.list': [] });
    assert.equal(await name.inputValue(), 'Root');

    await detail.getByRole('button', { name: /^Add to Children/ }).click();
    await nav.getByRole('button', { name: '1', exact: true }).waitFor();
    assert.deepEqual(await current(), { ...data, 'child.list': [{}] });
    await remove.click();
    await remove.waitFor({ state: 'detached', timeout: 5000 });
    assert.deepEqual(await current(), { ...data, 'child.list': [] });
    assert.equal(await prompt.count(), 0);

    await form.evaluate((el) => {
      el.config = {
        jsonformsExtended: { confirmation: { renderers: { mixed: { delete: 'always' } } } },
      };
    });
    await detail.getByRole('button', { name: /^Add to Children/ }).click();
    await remove.click();
    await prompt.getByRole('button', { name: 'Confirm', exact: true }).click();
    await remove.waitFor({ state: 'detached' });
    assert.deepEqual(await current(), { ...data, 'child.list': [] });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
