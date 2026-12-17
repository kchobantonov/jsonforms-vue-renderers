import assert from 'node:assert/strict';
import treeSchema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/schema.json' with { type: 'json' };
import treeRegistry from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischemas.json' with { type: 'json' };
import { assertValidFormData, mountTemplateForm } from './template-composition.mjs';
import { oneOfTriggers, selectOneOf } from './oneof-select.mjs';

const schema = {
  type: 'object',
  properties: {
    name: { type: 'string', title: 'Name' },
    child: { $ref: '#' },
  },
  required: ['name', 'child'],
  additionalProperties: false,
};
const uischema = { type: 'Control', scope: '#' };
const createButtonSelectors = {
  'jsonforms-vue-antdv': '.ant-btn',
  'jsonforms-vue-shadcn': '[data-slot="button"]',
  'jsonforms-vue-vuetify': '.v-btn',
};

async function waitForChange(page, form, predicate) {
  const node = await form.elementHandle();
  try {
    await page.waitForFunction(predicate, node);
  } finally {
    await node.dispose();
  }
}

async function assertNativeCreateButton(button, tag) {
  assert.equal(await button.count(), 1);
  assert.ok(
    await button.evaluate((el, selector) => el.matches(selector), createButtonSelectors[tag]),
  );
  assert.equal(await button.getAttribute('type'), 'button');
}

export async function testRecursiveObject(page, tag) {
  const data = { name: 'Root', child: { name: 'Leaf' } };
  const form = await mountTemplateForm(page, tag, { schema, uischema, data });
  try {
    const names = form.getByRole('textbox', { name: 'Name', exact: true });
    const add = form.getByRole('button', { name: 'Create object', exact: true });
    await names.nth(1).waitFor();
    assert.deepEqual(await names.evaluateAll((inputs) => inputs.map((input) => input.value)), [
      'Root',
      'Leaf',
    ]);
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    await assertNativeCreateButton(add, tag);
    assert.deepEqual(
      await form.evaluate((el) =>
        el.latestErrors.map(({ instancePath, keyword }) => [instancePath, keyword]),
      ),
      [['/child', 'required']],
    );

    await add.click();
    await names.nth(2).fill('Grandchild');
    await names.nth(2).press('Tab');
    await waitForChange(page, form, (el) => el.latestData?.child.child?.name === 'Grandchild');
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      name: 'Root',
      child: { name: 'Leaf', child: { name: 'Grandchild' } },
    });
    assert.equal(await add.count(), 1);

    await form.evaluate((el) => {
      el.readonly = true;
    });
    assert.equal(await add.isDisabled(), true);
    await form.evaluate((el) => {
      el.readonly = false;
      el.data = { name: 'Replacement' };
      el.schema = { ...el.schema, required: ['name'] };
    });
    await waitForChange(
      page,
      form,
      (el) => el.latestData?.name === 'Replacement' && el.latestErrors?.length === 0,
    );
    await names.nth(1).waitFor({ state: 'detached' });
    assert.equal(await names.count(), 1);
    assert.equal(await add.count(), 1);
    assert.equal(await add.isEnabled(), true);
  } finally {
    await form.evaluate((el) => el.remove());
  }

  const union = structuredClone(treeSchema);
  delete union.type;
  delete union.properties;
  union.oneOf = union.definitions.node.oneOf;
  union.default = {};
  union.definitions.folder.properties.children.items = { $ref: '#' };
  const recursiveFolder = await mountTemplateForm(page, tag, {
    schema: union,
    data: { kind: 'folder', name: 'Root folder', children: [] },
    uischema,
    uischemas: treeRegistry.map(({ match, uischema }) => ({
      tester: `(schema) => schema.properties?.kind?.const === ${JSON.stringify(match.equals)} ? ${match.rank} : -1`,
      uischema,
    })),
  });
  try {
    await recursiveFolder.getByRole('button', { name: /Add to Children/ }).click();
    await waitForChange(page, recursiveFolder, (el) => el.latestData?.children?.length === 1);
    assert.deepEqual(await recursiveFolder.evaluate((el) => el.latestData.children), [{}]);
    const branches = oneOfTriggers(recursiveFolder);
    await selectOneOf(page, branches.nth(1), 'File');
    await waitForChange(
      page,
      recursiveFolder,
      (el) => el.latestData?.children?.[0]?.kind === 'file',
    );
    const name = recursiveFolder.getByRole('textbox', { name: 'Name', exact: true }).nth(1);
    await name.fill('file.txt');
    await name.press('Tab');
    await waitForChange(
      page,
      recursiveFolder,
      (el) => el.latestData?.children?.[0]?.name === 'file.txt',
    );
    assert.deepEqual(await recursiveFolder.evaluate((el) => el.latestData), {
      kind: 'folder',
      name: 'Root folder',
      children: [{ kind: 'file', name: 'file.txt' }],
    });
    assert.deepEqual(await recursiveFolder.evaluate((el) => el.latestErrors), []);
  } finally {
    await recursiveFolder.evaluate((el) => el.remove());
  }
  await testRecursiveConditionalFields(page, tag);
}

async function testRecursiveConditionalFields(page, tag) {
  const conditional = {
    type: 'object',
    definitions: {
      Branch: {
        if: { properties: { kind: { const: 'business' } }, required: ['kind'] },
        // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional keyword.
        then: { properties: { vat: { type: 'string', title: 'VAT' } } },
        else: { properties: { nickname: { type: 'string', title: 'Nickname' } } },
      },
    },
    properties: { kind: { type: 'string' }, child: { $ref: '#' } },
    allOf: [{ $ref: '#/definitions/Branch' }],
  };
  const data = {
    kind: 'business',
    vat: 'Parent VAT',
    nickname: 'Parent hidden',
    child: { kind: 'personal', nickname: 'Child nick', vat: 'Child hidden' },
  };
  const form = await mountTemplateForm(page, tag, {
    schema: conditional,
    data,
    uischema,
    config: { jsonformsExtended: { conditionalFields: true } },
  });
  try {
    const vat = form.getByRole('textbox', { name: 'VAT', exact: true });
    const nickname = form.getByRole('textbox', { name: 'Nickname', exact: true });
    await nickname.waitFor();
    assert.equal(await vat.inputValue(), 'Parent VAT');
    assert.equal(await nickname.inputValue(), 'Child nick');
    await assertNativeCreateButton(
      form.getByRole('button', { name: 'Create object', exact: true }),
      tag,
    );
    await nickname.fill('Edited child');
    await nickname.press('Tab');
    await waitForChange(page, form, (el) => el.latestData?.child?.nickname === 'Edited child');
    await assertValidFormData(form, {
      ...data,
      child: { ...data.child, nickname: 'Edited child' },
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
