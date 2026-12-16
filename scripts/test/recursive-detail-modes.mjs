import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';

const inline = { type: 'Control', scope: '#/properties/note', label: 'Inline note' };
const treeControl = (detail) => ({
  type: 'Control',
  scope: '#/properties/root',
  options: {
    recursiveTree: { childrenProperty: 'children', labelProperty: 'name', detail },
  },
});

export async function testRecursiveDetailModes(page, tag) {
  const node = {
    type: 'object',
    title: 'Task',
    properties: {
      name: { type: 'string' },
      note: { type: 'string' },
      children: { type: 'array', items: { $ref: '#/definitions/node' } },
    },
  };
  const data = {
    root: {
      name: 'Parent',
      note: 'Keep parent',
      children: [{ name: 'Child', note: 'Keep child' }],
    },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { root: { $ref: '#/definitions/node' } },
      definitions: { node },
    },
    data,
    uischema: treeControl('gEnErAtE'),
    uischemas: [
      {
        tester:
          '(schema, scope, path) => schema.title === "Task" && path === "root.children.0" ? 10 : -1',
        uischema: { type: 'Control', scope: '#/properties/name', label: 'Registered name' },
      },
    ],
  });
  const editor = form.locator('.jsonforms-recursive-detail');
  const field = (name) => editor.getByRole('textbox', { name, exact: true });
  const setMode = (detail) =>
    form.evaluate((el, ui) => {
      el.uischema = ui;
    }, treeControl(detail));
  try {
    await form.getByRole('navigation').getByRole('button', { name: 'Child', exact: true }).click();
    await field('Note').waitFor();
    assert.equal(await field('Note').inputValue(), 'Keep child');
    assert.equal(await field('Name').inputValue(), 'Child');
    assert.equal(await field('Registered name').count(), 0);

    for (const mode of ['REGISTERED', 'generated', 'DEFAULT']) {
      await setMode(mode);
      await field('Registered name').waitFor();
      assert.equal(await field('Registered name').inputValue(), 'Child');
      assert.equal(await field('Note').count(), 0);
    }
    await setMode(inline);
    await field('Inline note').fill('Edited child');
    await field('Inline note').press('Tab');
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      root: { ...data.root, children: [{ name: 'Child', note: 'Edited child' }] },
    });

    await setMode('REGISTERED');
    await form.getByRole('navigation').getByRole('button', { name: 'Parent', exact: true }).click();
    assert.equal(await field('Note').inputValue(), 'Keep parent');
    assert.equal(await field('Registered name').count(), 0);
  } finally {
    await form.evaluate((el) => el.remove());
  }
  await testMixedGeneratedDetail(page, tag);
}

async function testMixedGeneratedDetail(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        value: {
          type: ['object', 'string'],
          properties: { name: { type: 'string' }, note: { type: 'string' } },
        },
      },
    },
    data: { value: { name: 'Ada', note: 'Generated mixed field' } },
    uischema: {
      type: 'Control',
      scope: '#/properties/value',
      options: { structuredLayout: 'nested', detail: 'REGISTERED', 'object-detail': 'gEnErAtE' },
    },
    uischemas: [
      {
        tester: '(_schema, _scope, path) => path === "value" ? 10 : -1',
        uischema: { type: 'Control', scope: '#/properties/name', label: 'Registered name' },
      },
    ],
  });
  try {
    const note = form.getByRole('textbox', { name: 'Note', exact: true });
    await note.waitFor();
    assert.equal(await note.inputValue(), 'Generated mixed field');
    assert.equal(
      await form.getByRole('textbox', { name: 'Registered name', exact: true }).count(),
      0,
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
