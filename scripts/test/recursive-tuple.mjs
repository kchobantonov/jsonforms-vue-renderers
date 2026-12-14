import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const fixed = {
  type: 'object',
  properties: { name: { type: 'string' }, fixedCode: { type: 'string', title: 'Fixed code' } },
};
const trailing = { type: 'object', properties: { name: { type: 'string' } } };
const data = {
  name: 'Root',
  children: [
    { name: 'Fixed', fixedCode: 'preserved' },
    { name: 'First tail' },
    { name: 'Last tail' },
  ],
};

async function testRecursiveTupleDialect(page, tag, modern) {
  const collection = modern
    ? { type: 'array', prefixItems: [fixed], items: trailing }
    : { type: 'array', items: [fixed], additionalItems: trailing };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: modern
        ? 'https://json-schema.org/draft/2020-12/schema'
        : 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: { name: { type: 'string' }, children: { $ref: '#/definitions/children' } },
      definitions: { children: collection },
    },
    uischema: {
      type: 'Control',
      scope: '#',
      options: { recursiveTree: { childrenProperty: 'children', labelProperty: 'name' } },
    },
    config: { restrict: false, jsonformsExtended: { confirmation: { default: 'never' } } },
    data,
  });
  const nav = form.getByRole('navigation');
  const detail = form.locator('.jsonforms-recursive-detail');
  const node = (name) => nav.getByRole('button', { name, exact: true });
  const remove = (name) =>
    nav
      .locator('[data-recursive-node]')
      .filter({ has: page.getByRole('button', { name, exact: true }) })
      .getByRole('button', { name: 'Delete', exact: true });
  const children = () => form.evaluate((element) => element.latestData.children);
  try {
    await node('Fixed').waitFor();
    assert.equal(await remove('Fixed').count(), 0);
    const link = detail.getByRole('button', { name: 'Fixed', exact: true });
    await link.click();
    assert.equal(await node('Fixed').getAttribute('aria-current'), 'true');
    const code = detail.getByRole('textbox', { name: 'Fixed code', exact: true });
    assert.equal(await code.inputValue(), 'preserved');
    await code.fill('edited');
    await code.press('Tab');
    await node('Root').click();
    await link.waitFor();
    assert.equal(
      await detail.getByRole('button', { name: 'Delete Item 1', exact: true }).count(),
      0,
    );
    assert.equal(await detail.getByRole('button', { name: /move (up|down)/i }).count(), 0);

    await detail.getByRole('button', { name: 'Delete Item 2', exact: true }).click();
    await node('First tail').waitFor({ state: 'detached' });
    assert.deepEqual(await children(), [
      { name: 'Fixed', fixedCode: 'edited' },
      { name: 'Last tail' },
    ]);
    await remove('Last tail').click();
    await node('Last tail').waitFor({ state: 'detached' });
    assert.deepEqual(await children(), [{ name: 'Fixed', fixedCode: 'edited' }]);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testRecursiveTuple(page, tag) {
  await testRecursiveTupleDialect(page, tag, false);
  await testRecursiveTupleDialect(page, tag, true);
}
