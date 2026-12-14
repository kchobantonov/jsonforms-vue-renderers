import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const uischema = { type: 'Control', scope: '#/properties/node' };
const data = { node: { label: 'Root', child: { label: 'Leaf' } } };
const createSchema = (useAnchor) => ({
  ...(useAnchor ? { $schema: 'https://json-schema.org/draft/2020-12/schema' } : {}),
  $id: 'https://example.test/tree.json',
  type: 'object',
  definitions: {
    Node: {
      $id: 'node.json',
      ...(useAnchor ? { $anchor: 'node' } : {}),
      type: 'object',
      properties: {
        label: { type: 'string', title: 'Node label', minLength: 2 },
        child: { $ref: useAnchor ? '#node' : '#' },
      },
    },
  },
  properties: {
    node: { $ref: useAnchor ? 'node.json#node' : '#/definitions/Node' },
  },
});

async function waitForValue(page, form, expected) {
  const node = await form.elementHandle();
  try {
    await page.waitForFunction(({ el, value }) => el.latestData?.node.child.label === value, {
      el: node,
      value: expected,
    });
  } finally {
    await node.dispose();
  }
}

async function editNestedResource(page, tag, useAnchor) {
  const form = await mountTemplateForm(page, tag, {
    schema: createSchema(useAnchor),
    uischema,
    data,
  });
  try {
    const label = form.getByRole('textbox', { name: 'Node label', exact: true });
    await label.nth(1).waitFor();
    assert.deepEqual(await label.evaluateAll((fields) => fields.map((field) => field.value)), [
      'Root',
      'Leaf',
    ]);
    assert.equal(await form.getByRole('button', { name: 'Create object' }).count(), 1);
    await label.nth(1).fill('x');
    await label.nth(1).press('Tab');
    await waitForValue(page, form, 'x');
    const errors = await form.evaluate((el) => el.latestErrors);
    assert.ok(
      errors.some(
        (error) => error.keyword === 'minLength' && error.instancePath === '/node/child/label',
      ),
    );
    await label.nth(1).fill('Renamed');
    await label.nth(1).press('Tab');
    await waitForValue(page, form, 'Renamed');
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      node: { label: 'Root', child: { label: 'Renamed' } },
    });
    await form.getByRole('button', { name: 'Create object', exact: true }).click();
    await label.nth(2).waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      node: { label: 'Root', child: { label: 'Renamed', child: {} } },
    });
    assert.equal(await form.getByRole('button', { name: 'Create object', exact: true }).count(), 1);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testSchemaResources(page, tag) {
  const requests = [];
  const target = /^https:\/\/example\.test\//;
  const record = async (route) => {
    requests.push(route.request().url());
    await route.abort();
  };
  await page.route(target, record);
  try {
    for (const useAnchor of [false, true]) await editNestedResource(page, tag, useAnchor);
    const missing = 'https://example.test/host-only.json';
    const form = await mountTemplateForm(page, tag, {
      schema: { type: 'object', properties: { node: { $ref: missing } } },
      uischema,
      data: { node: 'preserved' },
    });
    try {
      const diagnostic = form.getByRole('alert').filter({ hasText: missing });
      await diagnostic.waitFor();
      assert.equal(await form.evaluate((el) => el.latestData), undefined);
      await form.evaluate((el) => {
        el.schema = { type: 'object', properties: { node: { type: 'string', title: 'Node' } } };
      });
      assert.equal(await form.getByRole('textbox', { name: 'Node' }).inputValue(), 'preserved');
      await diagnostic.waitFor({ state: 'detached' });
    } finally {
      await form.evaluate((el) => el.remove());
    }
    assert.deepEqual(requests, []);
  } finally {
    await page.unroute(target, record);
  }
}
