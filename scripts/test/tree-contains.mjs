import assert from 'node:assert/strict';
import { mixedTreeRows } from './mixed-tree.mjs';
import { mountTemplateForm } from './template-composition.mjs';

const item = {
  type: 'object',
  properties: { name: { type: 'string' }, primary: { type: 'boolean' } },
};
const minimum = { contains: { $ref: '#/$defs/primary' }, minContains: 2, maxContains: 2 };
const primary = { type: 'object', required: ['primary'], properties: { primary: { const: true } } };
const data = {
  root: {
    name: 'Root',
    children: [
      { name: 'First', primary: true },
      { name: 'Second', primary: true },
      { name: 'Spare', primary: false },
    ],
  },
};

async function testTreeRemoval(page, tag, recursive) {
  const children = recursive
    ? { type: 'array', items: item, ...minimum }
    : { type: 'array', items: item, allOf: [minimum] };
  const root = {
    type: recursive ? 'object' : ['object', 'null'],
    properties: { name: { type: 'string' }, children },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $defs: { primary },
      type: 'object',
      properties: { root },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/root',
      options: recursive
        ? { recursiveTree: { childrenProperty: 'children', labelProperty: 'name' } }
        : {},
    },
    config: { restrict: true, jsonformsExtended: { confirmation: { default: 'always' } } },
    data,
  });
  const family = tag.split('-').at(-1);
  const tree = form.locator(
    recursive ? '[data-recursive-tree]' : `.jsonforms-${family}-mixed-tree-pane`,
  );
  const { rows } = mixedTreeRows(tree, family);
  const row = (index) =>
    recursive
      ? tree.locator('[data-recursive-node]').filter({
          has: page.getByRole('button', {
            name: data.root.children[index].name,
            exact: true,
          }),
        })
      : rows.filter({ has: page.getByText(`Item ${index}`, { exact: true }) });
  const remove = (index) => row(index).getByRole('button', { name: 'Delete', exact: true });
  const dialog = form.getByRole('dialog', { name: /^Delete (this )?value\?$/ });
  const setRestriction = (restrict) =>
    form.evaluate((element, restrict) => {
      element.config = { ...element.config, restrict };
    }, restrict);
  const currentChildren = () => form.evaluate((el) => el.latestData.root.children);
  const matchingChildren = data.root.children.slice(0, 2);
  async function confirmRemoval() {
    await dialog.getByRole('button', { name: 'Confirm' }).click();
    await dialog.waitFor({ state: 'hidden' });
  }

  try {
    if (!recursive) await tree.getByPlaceholder('Search tree...').fill('Item');
    await row(0).waitFor();
    assert.equal(await remove(0).count(), 0);
    assert.equal(await remove(1).count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    await remove(2).click();
    await confirmRemoval();
    await row(2).waitFor({ state: 'hidden' });
    assert.deepEqual(await currentChildren(), matchingChildren);

    await setRestriction(false);
    await remove(0).click();
    await dialog.waitFor();
    await setRestriction(true);
    await remove(0).waitFor({ state: 'hidden' });
    await confirmRemoval();
    assert.deepEqual(await currentChildren(), matchingChildren);

    await setRestriction(false);
    await remove(0).click();
    await confirmRemoval();
    assert.deepEqual(await currentChildren(), [data.root.children[1]]);
    assert.ok(
      await form.evaluate((el) =>
        el.latestErrors.some(
          (error) => error.keyword === 'contains' && error.instancePath === '/root/children',
        ),
      ),
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testTreeContainsRemoval(page, tag) {
  await testTreeRemoval(page, tag, false);
  await testTreeRemoval(page, tag, true);
}
