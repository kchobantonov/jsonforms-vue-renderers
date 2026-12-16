import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/schema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/data.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischema.json' with { type: 'json' };
import registry from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischemas.json' with { type: 'json' };
import translations from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/translations.json' with { type: 'json' };
import depthSchema from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/schema.json' with { type: 'json' };
import depthData from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/data.json' with { type: 'json' };
import depthUi from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/uischema.json' with { type: 'json' };
import depthRegistry from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/uischemas.json' with { type: 'json' };
import depthConfig from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/config.json' with { type: 'json' };
import { selectOneOf } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';
import { testRecursiveTuple } from './recursive-tuple.mjs';
import { testRecursiveRenameComposition } from './recursive-rename.mjs';
import { testRecursiveLiteralMembers } from './recursive-literal.mjs';
import { testRecursiveDetailModes } from './recursive-detail-modes.mjs';
import { startComposition, finishComposition } from './text.mjs';

const branchLayouts = (registry) =>
  registry.map(({ match, uischema }) => ({
    tester: `(schema) => schema.properties?.kind?.const === ${JSON.stringify(match.equals)} ? ${match.rank} : -1`,
    uischema,
  }));

const uischemas = branchLayouts(registry);

async function change(page, form, matches, value) {
  const handle = await form.elementHandle();
  try {
    await page.waitForFunction(matches, { el: handle, value });
  } finally {
    await handle.dispose();
  }
}

async function checkKeyboardNavigation(nav, tag) {
  const tree = nav.getByRole('tree');
  const root = tree.getByRole('treeitem', { name: 'Documents', exact: true });
  const child = tree.getByRole('treeitem', { name: 'readme.txt', exact: true });
  const antd = tag.endsWith('antdv');
  const keyboard = antd ? tree.getByRole('textbox', { name: 'for screen reader' }) : root;
  assert.equal(await root.getAttribute('aria-expanded'), 'true');
  await keyboard.press('ArrowLeft');
  await child.waitFor({ state: 'hidden' });
  assert.equal(await root.getAttribute('aria-expanded'), 'false');
  await keyboard.press('ArrowRight');
  await child.waitFor();
  await keyboard.press('ArrowDown');
  await (antd ? keyboard : child).press('Enter');
  assert.equal(await child.getAttribute('aria-selected'), 'true');
}

export async function testRecursiveTree(page, tag) {
  const treeUi = uischema.elements[3].elements[0];
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    uischemas,
    translations,
    uischema: treeUi,
  });
  const tree = form.locator('[data-recursive-tree]');
  const nav = tree.getByRole('navigation');
  const detail = tree.locator('.jsonforms-recursive-detail');
  const row = (label) =>
    nav.locator('[data-recursive-node]').filter({
      has: page.getByRole('button', { name: label, exact: true }),
    });
  const node = (label) => row(label).getByRole('button', { name: label, exact: true });
  const [buttonSelector, inputSelector] = tag.endsWith('antdv')
    ? ['.ant-btn', '.ant-input']
    : tag.endsWith('shadcn')
      ? ['[data-slot="button"]', '[data-slot="input"]']
      : ['.v-btn', '.v-text-field input'];
  try {
    await node('Documents').waitFor();
    await node('Documents').and(tree.locator(buttonSelector)).waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    assert.equal(await nav.locator('[data-recursive-node]:visible').count(), 3);
    assert.equal(await detail.getByRole('textbox', { name: 'Name', exact: true }).count(), 1);
    assert.equal(await row('Documents').getByRole('button', { name: 'Delete' }).count(), 0);

    await checkKeyboardNavigation(nav, tag);
    assert.equal(
      await detail.getByRole('textbox', { name: 'Name', exact: true }).inputValue(),
      'readme.txt',
    );
    await node('Archive').click();
    await detail.getByRole('textbox', { name: 'Name', exact: true }).waitFor();
    assert.equal(
      await detail.getByRole('textbox', { name: 'Name', exact: true }).inputValue(),
      'Archive',
    );
    await node('notes.txt').waitFor({ state: 'hidden' });
    // The child link opens the detail and reveals the selected node in the tree.
    await detail
      .getByRole('button', { name: 'notes.txt', exact: true })
      .and(detail.locator(buttonSelector))
      .click();
    assert.equal(
      await detail.getByRole('textbox', { name: 'Content', exact: true }).inputValue(),
      'Saved notes',
    );
    assert.equal(await node('notes.txt').getAttribute('aria-current'), 'true');
    assert.equal(
      await nav
        .getByRole('treeitem', { name: 'Archive', exact: true })
        .getAttribute('aria-expanded'),
      'true',
    );

    await row('notes.txt')
      .getByRole('button', { name: 'Rename' })
      .and(nav.locator(buttonSelector))
      .click();
    const rename = nav
      .getByRole('textbox', { name: 'Rename node' })
      .and(nav.locator(inputSelector));
    await rename.fill('');
    await nav.getByRole('button', { name: 'Confirm' }).and(nav.locator(buttonSelector)).click();
    await nav.getByRole('alert').getByText('Enter a valid name.').waitFor();
    await rename.fill('rev.txt');
    await rename.press('Enter');
    await node('rev.txt').waitFor();
    assert.deepEqual(
      await form.evaluate((el) => el.latestData.populated.children[0]),
      data.populated.children[0],
    );

    await row('rev.txt').getByRole('button', { name: 'Delete' }).click();
    const dialog = form.getByRole('dialog', { name: 'Delete this value?' });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    assert.equal(await node('rev.txt').getAttribute('aria-current'), 'true');
    await row('rev.txt').getByRole('button', { name: 'Delete' }).click();
    await dialog.getByRole('button', { name: 'Confirm' }).click();
    await node('rev.txt').waitFor({ state: 'detached' });
    assert.equal(await node('Archive').getAttribute('aria-current'), 'true');
    assert.deepEqual(await form.evaluate((el) => el.latestData.populated.children[1].children), []);

    const add = detail.getByRole('button', { name: /Add to Children/ });
    await add.click();
    await change(
      page,
      form,
      ({ el }) => el.latestData?.populated.children[1].children.length === 1,
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData.populated.children[1].children), [
      {},
    ]);
    await detail.getByRole('button', { name: '1', exact: true }).click();
    const select = detail.getByRole('combobox', { name: 'Kind' });
    await selectOneOf(page, select, 'Folder');
    await change(
      page,
      form,
      ({ el }) => el.latestData?.populated.children[1].children[0].kind === 'folder',
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData.populated.children[1].children[0]), {
      kind: 'folder',
      children: [],
    });
    await form.evaluate((el) => {
      el.readonly = true;
    });
    await node('readme.txt').click();
    assert.equal(
      await detail.getByRole('textbox', { name: 'Name', exact: true }).inputValue(),
      'readme.txt',
    );
    assert.equal(await nav.getByRole('button', { name: 'Rename' }).count(), 0);
    assert.equal(await nav.getByRole('button', { name: 'Delete' }).count(), 0);
  } finally {
    await form.evaluate((el) => el.remove());
  }

  const invalid = await mountTemplateForm(page, tag, {
    schema,
    data,
    uischemas,
    translations,
    uischema: { ...treeUi, scope: '#/properties/invalid' },
  });
  const invalidRoot = invalid.locator('[data-recursive-node]').first();
  const invalidNav = invalid.getByRole('navigation');
  const invalidChild = invalidNav.getByRole('button', { name: '1', exact: true });
  const invalidKeyboard = tag.endsWith('antdv')
    ? invalidNav.getByRole('textbox', { name: 'for screen reader' })
    : invalidNav.getByRole('treeitem', { name: 'Review', exact: true });
  try {
    await invalidRoot.locator('[data-container-validation]').waitFor();
    const detail = invalid.locator('.jsonforms-recursive-detail');
    const summary = detail.locator(':scope > [data-error-summary]');
    const showDetails = detail.getByRole('button', { name: 'Show error details', exact: true });
    await showDetails.first().press('Enter');
    await summary.getByText('Children / 1 / Name', { exact: true }).first().waitFor();
    await invalid.evaluate((el) => {
      el.locale = 'bg';
    });
    await summary.getByText('Деца / 1 / Име', { exact: true }).first().waitFor();
    await invalid.evaluate((el) => {
      el.locale = 'en';
    });
    await invalidKeyboard.press('ArrowLeft');
    await invalidChild.waitFor({ state: 'hidden' });
    await invalidRoot.locator('[data-container-validation]').waitFor();
    await invalid.evaluate((el) => {
      el.validationMode = 'ValidateAndHide';
    });
    await invalidRoot.locator('[data-container-validation]').waitFor({ state: 'hidden' });
    await summary.waitFor({ state: 'hidden' });
    await invalid.evaluate((el) => {
      el.validationMode = 'ValidateAndShow';
    });
    await invalidRoot.locator('[data-container-validation]').waitFor();
    await invalidKeyboard.press('ArrowRight');
    await invalidChild.click();
    await showDetails.first().press('Enter');
    await summary.getByText('Name', { exact: true }).first().waitFor();
    assert.equal(await summary.getByText('Children / 1 / Name', { exact: true }).count(), 0);
    const name = invalid.getByRole('textbox', { name: 'Name', exact: true });
    await name.fill('review.txt');
    await name.press('Tab');
    await change(
      page,
      invalid,
      ({ el }) => el.latestData?.invalid.children[0].name === 'review.txt',
    );
    await invalidRoot.locator('[data-container-validation]').waitFor({ state: 'hidden' });
    await summary.waitFor({ state: 'hidden' });
    assert.deepEqual(await invalid.evaluate((el) => el.latestErrors), []);
  } finally {
    await invalid.evaluate((el) => el.remove());
  }

  const guardedSchema = structuredClone(schema);
  guardedSchema.definitions.folder.properties.children.minItems = 1;
  const guarded = await mountTemplateForm(page, tag, {
    schema: guardedSchema,
    data,
    uischemas,
    translations,
    uischema: treeUi,
  });
  const guardedRow = (label) =>
    guarded.locator('[data-recursive-node]').filter({
      has: page.getByRole('button', { name: label, exact: true }),
    });
  try {
    await guardedRow('Archive').getByRole('button', { name: 'Archive', exact: true }).click();
    await guarded
      .locator('.jsonforms-recursive-detail')
      .getByRole('button', { name: 'notes.txt', exact: true })
      .click();
    await guardedRow('notes.txt').getByRole('button', { name: 'notes.txt', exact: true }).waitFor();
    assert.equal(await guardedRow('notes.txt').getByRole('button', { name: 'Delete' }).count(), 0);
    await guardedRow('readme.txt').getByRole('button', { name: 'Delete' }).click();
    const dialog = guarded.getByRole('dialog', { name: 'Delete this value?' });
    await dialog.waitFor();
    await guarded.evaluate((el) => {
      const replacement = JSON.parse(JSON.stringify(el.latestData));
      replacement.populated.children[0].name = 'replacement.txt';
      el.data = replacement;
    });
    await guardedRow('replacement.txt')
      .getByRole('button', { name: 'replacement.txt', exact: true })
      .waitFor();
    await dialog.getByRole('button', { name: 'Confirm' }).click();
    await dialog.waitFor({ state: 'detached' });
    assert.equal(
      await guarded.evaluate((el) => el.latestData.populated.children[0].name),
      'replacement.txt',
    );
    assert.equal(await guarded.evaluate((el) => el.latestData.populated.children.length), 2);
  } finally {
    await guarded.evaluate((el) => el.remove());
  }
  await checkDeleteConfirmationDrafts(page, tag, treeUi);
  await checkReadonlyAncestor(page, tag, treeUi);
  await checkReplacedSelection(page, tag, treeUi);
  await testTreeDepth(page, tag);
  await testRecursiveTuple(page, tag);
  await testRecursiveRenameComposition(page, tag);
  await testEnclosingTreeConstraints(page, tag);
  await testRecursiveLiteralMembers(page, tag);
  await testRecursiveDetailModes(page, tag);
}

export async function testEnclosingTreeConstraints(page, tag) {
  const nodeSchema = {
    type: 'object',
    required: ['kind'],
    properties: {
      name: { type: 'string', minLength: 3 },
      children: { type: 'array', minItems: 1, items: { $ref: '#/definitions/node' } },
    },
    oneOf: [
      { title: 'File', properties: { kind: { const: 'file' } } },
      {
        title: 'Folder',
        properties: { kind: { const: 'folder' }, children: { type: 'array', maxItems: 2 } },
      },
    ],
  };
  const input = {
    kind: 'folder',
    name: 'Root folder',
    children: [{ kind: 'file', name: 'Document' }],
  };
  const form = await mountTemplateForm(page, tag, {
    schema: { ...nodeSchema, definitions: { node: nodeSchema } },
    uischema: {
      type: 'Control',
      scope: '#',
      options: {
        recursiveTree: {
          childrenProperty: 'children',
          labelProperty: 'name',
          detail: { type: 'Control', scope: '#/properties/name' },
        },
      },
    },
    config: { jsonformsExtended: { confirmation: { default: 'never' } } },
    data: input,
  });
  const nav = form.getByRole('navigation');
  const child = nav.locator('[data-recursive-node]').filter({
    has: page.getByRole('button', { name: 'Document', exact: true }),
  });
  try {
    await child.getByRole('button', { name: 'Document', exact: true }).waitFor();
    assert.equal(await child.getByRole('button', { name: 'Delete', exact: true }).count(), 0);
    await child.getByRole('button', { name: 'Rename', exact: true }).click();
    const name = nav.getByRole('textbox', { name: 'Rename node', exact: true });
    await name.fill('x');
    await name.press('Enter');
    assert.deepEqual(await form.evaluate((el) => el.latestData), input);
    await name.fill('Renamed');
    await name.press('Enter');
    await nav.getByRole('button', { name: 'Renamed', exact: true }).waitFor();
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkDeleteConfirmationDrafts(page, tag, treeUi) {
  const form = await mountTemplateForm(page, tag, { schema, data, uischemas, uischema: treeUi });
  const nav = form.getByRole('navigation');
  const archive = nav.getByRole('button', { name: 'Archive', exact: true });
  const remove = nav
    .locator('[data-recursive-node]')
    .filter({ has: page.getByRole('button', { name: 'Archive', exact: true }) })
    .getByRole('button', { name: 'Delete', exact: true });
  const dialog = form.getByRole('dialog', { name: 'Delete this value?', exact: true });
  const confirm = dialog.getByRole('button', { name: 'Confirm', exact: true });
  const content = form
    .locator('.jsonforms-recursive-detail')
    .getByRole('textbox', { name: 'Content', exact: true, includeHidden: true });
  try {
    await nav.getByRole('button', { name: 'readme.txt', exact: true }).click();
    const initial = data.populated.children[0].content;
    assert.equal(await content.inputValue(), initial);
    await remove.click();
    await dialog.waitFor();
    // A composition event can arrive after the confirmation has already opened.
    await startComposition(content, 'Unfinished content');
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), true);
    await confirm.click();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
    assert.equal(await content.inputValue(), 'Unfinished content');
    await finishComposition(content, initial);
    await content.press('Tab');

    await remove.click();
    await dialog.waitFor();
    const editor = await content.elementHandle();
    try {
      await confirm.evaluate((button, input) => {
        input.value = 'Queued content';
        input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        button.click();
      }, editor);
    } finally {
      await editor.dispose();
    }
    await archive.waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((el) => el.latestData.populated.children), [
      { ...data.populated.children[0], content: 'Queued content' },
    ]);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkReplacedSelection(page, tag, treeUi) {
  const form = await mountTemplateForm(page, tag, { schema, data, uischemas, uischema: treeUi });
  const detail = form.locator('.jsonforms-recursive-detail');
  const name = detail.getByRole('textbox', { name: 'Name', exact: true });
  const nav = form.getByRole('navigation');
  const next = nav.getByRole('button', { name: 'Archive', exact: true });
  try {
    await name.waitFor();
    const original = await name.elementHandle();
    try {
      await next.evaluate((button, input) => {
        const host = button.getRootNode().host;
        host.addEventListener(
          'change',
          ({ detail }) => {
            const [change] = Array.isArray(detail) ? detail : [detail];
            const populated = JSON.parse(JSON.stringify(change.data.populated));
            populated.children[1].name = 'Replacement';
            host.data = { ...change.data, populated };
          },
          { once: true },
        );
        input.focus();
        input.value = 'Edited documents';
        input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        button.click();
      }, original);
    } finally {
      await original.dispose();
    }
    const replacement = nav.getByRole('button', { name: 'Replacement', exact: true });
    await replacement.waitFor();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await name.inputValue(), 'Edited documents');
    assert.equal(await replacement.getAttribute('aria-current'), null);
    await replacement.press('Enter');
    assert.equal(await name.inputValue(), 'Replacement');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function checkReadonlyAncestor(page, tag, treeUi) {
  const readonlySchema = structuredClone(schema);
  readonlySchema.definitions.folder.readOnly = true;
  const form = await mountTemplateForm(page, tag, {
    schema: readonlySchema,
    data,
    uischemas,
    translations,
    uischema: treeUi,
  });
  const detail = form.locator('.jsonforms-recursive-detail');
  const nav = form.getByRole('navigation');
  try {
    await nav.getByRole('button', { name: 'Archive', exact: true }).click();
    await detail.getByRole('button', { name: 'notes.txt', exact: true }).click();
    const name = detail.getByRole('textbox', { name: 'Name', exact: true });
    assert.equal(await name.inputValue(), 'notes.txt');
    assert.equal(await name.isEditable(), false);
    assert.equal(await nav.getByRole('button', { name: 'Rename', exact: true }).count(), 0);
    assert.equal(await nav.getByRole('button', { name: 'Delete', exact: true }).count(), 0);
    assert.deepEqual(await form.evaluate((el) => el.latestData), data);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testTreeDepth(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: depthSchema,
    data: depthData,
    config: depthConfig,
    uischema: depthUi,
    uischemas: branchLayouts(depthRegistry),
  });
  try {
    const add = form.getByRole('button', { name: /Add to Children/ });
    await add.nth(4).waitFor();
    assert.equal(await add.count(), 5);
    for (let index = 0; index < 4; index++) assert.equal(await add.nth(index).isEnabled(), true);
    assert.equal(await add.nth(4).isDisabled(), true);
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);

    const overflow = structuredClone(depthData);
    const fifth = overflow.tree.children[0].children[0].children[0].children[0];
    fifth.children.push({ kind: 'file', name: 'Level 6' });
    const path = '/tree/children/0/children/0/children/0/children/0/children';
    await form.evaluate((el, value) => {
      el.data = value;
    }, overflow);
    await change(
      page,
      form,
      ({ el, value }) =>
        el.latestErrors?.some(
          (error) => error.keyword === 'maxItems' && error.instancePath === value,
        ),
      path,
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData), overflow);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}
