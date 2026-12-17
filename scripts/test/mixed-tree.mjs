import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';
import { testMixedTreeArrayPositions, testMixedTreeFixedTypes } from './mixed-tree-fixed-types.mjs';
import { testMixedTreeRegisteredDetails } from './mixed-tree-registered-details.mjs';
import { testMixedTreeBreadcrumbs } from './mixed-tree-breadcrumbs.mjs';
import { testMixedNestedNavigation } from './mixed-tree-navigation.mjs';
import { testMixedTreeViewports } from './mixed-tree-viewports.mjs';

const literalTree = behavior.find(({ id }) => id === 'literal-tree-selected-editor').input;

function mixedTreeRowSelector(family) {
  if (family === 'vuetify') return '[role="treeitem"]';
  return `.jsonforms-${family}-mixed-tree-${family === 'antdv' ? 'title' : 'row'}`;
}

export function mixedTreeRows(tree, family) {
  const selector = mixedTreeRowSelector(family);
  return {
    rows: tree.locator(selector),
    root: tree.locator(`${selector}[data-mixed-tree-root]`),
    descendants: tree.locator(`${selector}:not([data-mixed-tree-root])`),
  };
}

function expandMixedTreeRow(tree, page, family, title) {
  const row = tree
    .locator(family === 'antdv' ? '.ant-tree-treenode' : mixedTreeRowSelector(family))
    .filter({ has: page.getByText(title, { exact: true }) });
  const expand =
    family === 'antdv'
      ? row.locator('.ant-tree-switcher')
      : row.getByRole('button', { name: /^Expand/ });
  return expand.click();
}

export async function testMixedTree(page, tag) {
  await testMixedTreeDraftNavigation(page, tag);
  await testMixedTreeDeleteContext(page, tag);
  if (tag === 'jsonforms-vue-antdv') {
    await testAntdvMixedPanel(page, tag);
    await testAntdvTreeKeyboard(page, tag);
  }
  if (tag !== 'jsonforms-vue-antdv') await testTreeKeyboard(page, tag);
  if (tag === 'jsonforms-vue-shadcn') await testShadcnDisclosure(page, tag);
  if (tag === 'jsonforms-vue-vuetify') await testVuetifyMixedPanel(page, tag);
  await testFilterRecovery(page, tag);
  await testMixedTreeViewports(page, tag);
  await testMixedNestedNavigation(page, tag);
  await testMixedTreeBreadcrumbs(page, tag);
  await testMixedTreeFixedTypes(page, tag);
  await testMixedTreeArrayPositions(page, tag);
  await testMixedTreeRegisteredDetails(page, tag);
  await testMixedTreeConjunctiveProperties(page, tag);
  await testSelectedValueClearing(page, tag);
  const form = await mountTree(page, tag);
  const { family, tree, detail, row, select: selectRow } = mixedTreeDetail(page, form, tag);
  const search = tree.getByPlaceholder('Search tree...');

  await search.fill('customer');
  await selectRow('customer');
  await row('customer').getByRole('button', { name: 'Rename', exact: true }).click();
  const renameClass = `.jsonforms-${family}-mixed-rename-input`;
  const renameEditor = tree.locator(`input${renameClass}, ${renameClass} input`);
  await renameEditor.fill('client');
  await renameEditor.press('Enter');
  await row('customer').waitFor({ state: 'hidden' });
  assert.equal(await search.inputValue(), 'customer');
  assert.equal(await form.evaluate((element) => element.treeData.payload.client.flag), true);

  await search.fill('a.b');
  await tree.getByRole('button', { name: 'Show primitive values' }).click();
  await selectRow('a.b');
  const literal = detail.getByRole('textbox');
  assert.equal(await literal.inputValue(), 'literal value');

  await tree.getByRole('button', { name: 'Hide primitive values' }).click();
  await row('a.b').waitFor({ state: 'hidden' });
  await literal.fill('edited literal');
  await literal.press('Tab');
  await page.waitForFunction(
    (tag) =>
      document.querySelectorAll(tag)[document.querySelectorAll(tag).length - 1].treeData.payload[
        'a.b'
      ] === 'edited literal',
    tag,
  );
  assert.equal(await form.evaluate((element) => element.treeData.payload.a.b), 'nested value');

  await search.fill('client');
  const deleteButton = row('client').getByRole('button', { name: 'Delete', exact: true });
  await deleteButton.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Delete value?', exact: true });
  await dialog.getByText(/This will remove all nested content/).waitFor();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await form.evaluate((element) => element.treeData.payload.client.flag), true);
  await deleteButton.click();
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await row('client').waitFor({ state: 'hidden' });
  assert.equal(
    await form.evaluate((element) => Object.hasOwn(element.treeData.payload, 'client')),
    false,
  );
  await form.evaluate((element) => element.remove());
  for (const key of ['name', literalTree.keys[0]]) await testReplacement(page, tag, key);
}

export async function testMixedTreeDeleteContext(page, tag) {
  const family = tag.split('-').at(-1);
  const form = await mountTree(page, tag);
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const customer = tree.locator(mixedTreeRowSelector(family)).filter({
    has: page.getByText('customer', { exact: true }),
  });
  const remove = customer.getByRole('button', { name: 'Delete', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Delete value?', exact: true });
  try {
    await tree.getByPlaceholder('Search tree...').fill('customer');
    await remove.click();
    await dialog.waitFor();
    await form.evaluate((el) => {
      el.config = { jsonformsExtended: { mixed: { structuredLayout: 'nested' } } };
    });
    await tree.waitFor({ state: 'hidden' });
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });

    await form.evaluate((el) => (el.config = {}));
    await remove.click();
    await dialog.waitFor();
    await form.evaluate((el) => (el.readonly = true));
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
    assert.deepEqual(await form.evaluate((el) => el.treeData.payload.customer), { flag: true });

    await form.evaluate((el) => (el.readonly = false));
    await remove.click();
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
    await customer.waitFor({ state: 'hidden' });
    assert.equal(
      await form.evaluate((el) => Object.hasOwn(el.treeData.payload, 'customer')),
      false,
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMixedTreeDraftNavigation(page, tag) {
  await testMixedTreeArrayRebase(page, tag);
  const family = tag.split('-').at(-1);
  const data = { payload: { quantity: 2, note: 'Keep this note', unrelated: 'Remove me' } };
  const form = await mountTemplateForm(page, tag, {
    data,
    schema: {
      type: 'object',
      properties: {
        payload: {
          type: ['object', 'string'],
          properties: {
            quantity: { type: 'integer' },
            note: { type: 'string' },
            unrelated: { type: 'string' },
          },
        },
      },
    },
    uischema: {
      type: 'Control',
      scope: '#/properties/payload',
      options: { confirmation: { delete: 'never' } },
    },
  });
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const detail = form.locator(`.jsonforms-${family}-mixed-detail-pane`);
  const quantity = detail.locator('input:not([role="combobox"])').filter({ visible: true });
  const quantityRow = tree.getByText('quantity', { exact: true });
  const note = tree.getByText('note', { exact: true });
  const noteEditor = detail.getByRole('textbox');
  const removeUnrelated = tree
    .locator(mixedTreeRowSelector(family))
    .filter({ has: page.getByText('unrelated', { exact: true }) })
    .getByRole('button', { name: 'Delete', exact: true });
  const queueNoteAndDelete = async (value) => {
    const button = await removeUnrelated.elementHandle();
    try {
      await noteEditor.evaluate(
        (input, { value, button }) => {
          input.focus();
          input.value = value;
          input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
          button.click();
        },
        { value, button },
      );
    } finally {
      await button.dispose();
    }
  };
  try {
    await tree.getByRole('button', { name: 'Show primitive values' }).click();
    await quantityRow.click();
    await quantity.fill('2.5');
    await detail.getByText('Enter a whole number.').waitFor();
    await note.click();
    await removeUnrelated.evaluate((element) => element.click());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await quantity.inputValue(), '2.5');
    assert.deepEqual(await form.evaluate((element) => element.latestData), data);

    await quantity.fill('7');
    await note.click();
    assert.equal(await noteEditor.inputValue(), 'Keep this note');
    assert.equal(await form.evaluate((element) => element.latestData.payload.quantity), 7);

    await queueNoteAndDelete('Queued note');
    await removeUnrelated.waitFor({ state: 'detached' });
    assert.deepEqual(await form.evaluate((element) => element.latestData.payload), {
      quantity: 7,
      note: 'Queued note',
    });

    await form.evaluate((element) => {
      element.addEventListener(
        'change',
        () =>
          (element.data = {
            payload: { quantity: 11, note: 'Edited note', unrelated: 'Host node' },
          }),
        { once: true },
      );
    });
    await noteEditor.fill('Edited note');
    // Dispatch without blur so that the navigation action settles the draft.
    await quantityRow.evaluate((element) => element.click());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await noteEditor.inputValue(), 'Edited note');
    assert.equal(await form.evaluate((element) => element.latestData.payload.quantity), 11);

    await form.evaluate((element) => {
      element.addEventListener(
        'change',
        () =>
          (element.data = {
            payload: { quantity: 12, note: 'Second queued note', unrelated: 'Host node' },
          }),
        { once: true },
      );
    });
    await queueNoteAndDelete('Second queued note');
    await page.waitForFunction(
      (element) => element.latestData?.payload?.quantity === 12,
      await form.elementHandle(),
    );
    assert.deepEqual(await form.evaluate((element) => element.latestData.payload), {
      quantity: 12,
      note: 'Second queued note',
      unrelated: 'Host node',
    });
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testMixedTreeArrayRebase(page, tag) {
  const people = Array.from({ length: 11 }, (_, index) => ({ name: `Person ${index}` }));
  people[10].favorite = 'Coffee';
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: ['array', 'null'],
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, favorite: { type: 'string' } },
      },
    },
    uischema: { type: 'Control', scope: '#', label: 'People' },
    data: people,
  });
  try {
    const tree = form.getByRole('region', { name: 'Value structure', exact: true });
    const detail = form.getByRole('region', { name: 'Selected value', exact: true });
    const search = tree.getByPlaceholder('Search tree...');
    await tree.getByRole('button', { name: 'Show primitive values', exact: true }).press('Space');
    await search.fill('favorite');
    const favorite = tree.getByText('favorite', { exact: true });
    await favorite.click();
    const editor = detail.getByRole('textbox');
    assert.equal(await editor.inputValue(), 'Coffee');
    await search.fill('name');
    await favorite.waitFor({ state: 'hidden' });

    const { rows } = mixedTreeRows(tree, tag.split('-').at(-1));
    const second = rows.filter({ has: page.getByText('Item 1', { exact: true }) });
    await second.getByRole('button', { name: 'Delete', exact: true }).press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Delete value?', exact: true });
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
    await detail.getByRole('link', { name: 'Item 9', exact: true }).waitFor();
    assert.equal(await search.inputValue(), 'name');
    await tree.getByRole('button', { name: 'Hide primitive values', exact: true }).waitFor();
    assert.equal(await editor.inputValue(), 'Coffee');

    await editor.fill('Tea');
    await editor.press('Tab');
    const expected = [
      ...people.slice(0, 1),
      ...people.slice(2, 10),
      { ...people[10], favorite: 'Tea' },
    ];
    assert.deepEqual(await form.evaluate((el) => el.latestData), expected);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testFilterRecovery(page, tag) {
  const family = tag.split('-').at(-1);
  const data = { payload: { 'a.b': 'Original', a: { b: 'Neighbor' } } };
  const form = await mountTemplateForm(page, tag, {
    data,
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $id: 'https://example.test/mixed-tree.schema.json',
      type: 'object',
      $defs: {
        payload: {
          $id: 'payload.schema.json',
          $anchor: 'payload',
          type: ['object', 'string'],
          properties: {
            'a.b': { $ref: '#text' },
            a: { type: 'object', properties: { b: { type: 'string' } } },
          },
          $defs: { text: { $anchor: 'text', type: 'string', minLength: 4 } },
        },
      },
      properties: { payload: { $ref: 'payload.schema.json#payload' } },
    },
    uischema: { type: 'Control', scope: '#/properties/payload' },
  });
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const { rows, root, descendants } = mixedTreeRows(tree, family);
  const search = tree.getByPlaceholder('Search tree...');
  const detail = form.locator(`.jsonforms-${family}-mixed-detail-pane`);
  const field = detail.getByRole('textbox');
  const viewport = page.viewportSize();
  try {
    await root.waitFor();
    await search.fill('a.b');
    await descendants.first().waitFor({ state: 'hidden' });
    const show = root.getByRole('button', { name: 'Show primitive values', exact: true });
    await page.keyboard.press('Tab');
    await show.focus();
    const tooltip = page
      .locator('[role="tooltip"], [data-slot="tooltip-content"]')
      .filter({ hasText: 'Show primitive values', visible: true })
      .first();
    await tooltip.waitFor({ timeout: 5000 });
    if (family === 'antdv') {
      assert.equal(
        await tooltip.evaluate((element) => getComputedStyle(element).pointerEvents),
        'none',
      );
    }
    await show.press('Space');
    const match = rows.getByText('a.b', { exact: true });
    await match.waitFor();
    assert.equal(await search.inputValue(), 'a.b');
    const hide = root.getByRole('button', { name: 'Hide primitive values' });
    assert.equal(
      await hide.evaluate((element) => element === element.getRootNode().activeElement),
      true,
    );
    await match.click();
    assert.equal(await field.inputValue(), 'Original');
    await field.evaluate((input) => (input.dataset.selectionProbe = 'retained'));

    await hide.press('Space');
    await match.waitFor({ state: 'hidden' });
    await field.fill('bad');
    await field.press('Tab');
    await page.waitForFunction(
      (tag) =>
        [...document.querySelectorAll(tag)]
          .at(-1)
          ?.latestErrors?.some(
            (error) => error.keyword === 'minLength' && error.instancePath === '/payload/a.b',
          ),
      tag,
    );
    await field.fill('Restored');
    await field.press('Tab');
    await page.waitForFunction(
      (tag) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.payload['a.b'] === 'Restored',
      tag,
    );
    assert.deepEqual(await form.evaluate((el) => el.latestData), {
      payload: { 'a.b': 'Restored', a: { b: 'Neighbor' } },
    });
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), []);
    await tree.getByRole('button', { name: 'Show primitive values' }).press('Space');
    await match.waitFor();
    await search.fill('');
    await expandMixedTreeRow(tree, page, family, 'a');
    const nested = rows.getByText('b', { exact: true });
    await nested.waitFor();
    await search.fill('no matching tree nodes');
    await descendants.first().waitFor({ state: 'hidden' });
    assert.ok(await root.isVisible());
    await search.fill('');
    await nested.waitFor();
    assert.equal(await field.getAttribute('data-selection-probe'), 'retained');
    assert.equal(await field.inputValue(), 'Restored');
    if (family === 'shadcn') {
      const splitter = form.locator('.jsonforms-shadcn-mixed-splitter');
      await splitter.waitFor();
      const desktopTree = await tree.boundingBox();
      assert.ok((await detail.boundingBox()).x >= desktopTree.x + desktopTree.width - 1);
      await splitter.press('ArrowRight');
      await waitForWiderTree(page, tree, desktopTree.width);
      const resizedWidth = (await tree.boundingBox()).width;
      await page.setViewportSize({ ...viewport, width: 420 });
      await splitter.waitFor({ state: 'hidden' });
      const treeBox = await tree.boundingBox();
      assert.ok((await detail.boundingBox()).y >= treeBox.y + treeBox.height);
      assert.equal(await field.getAttribute('data-selection-probe'), 'retained');
      await page.setViewportSize(viewport);
      await splitter.waitFor();
      assert.ok(Math.abs((await tree.boundingBox()).width - resizedWidth) <= 1);
      assert.equal(await field.getAttribute('data-selection-probe'), 'retained');
    }
  } finally {
    await form.evaluate((el) => el.remove());
    if (family === 'shadcn') await page.setViewportSize(viewport);
  }
}

async function settleFirstItemEdit(field, form, key, value) {
  await field.press('Tab');
  const element = await form.elementHandle();
  try {
    await form
      .page()
      .waitForFunction(
        ({ element, key, value }) => element.latestData?.payload[0]?.[key] === value,
        { element, key, value },
      );
  } finally {
    await element.dispose();
  }
}

async function testReplacement(page, tag, key) {
  const family = tag.split('-').at(-1);
  const data = {
    note: 'Original note',
    payload: [
      { id: 'first', [key]: 'Shared label' },
      { id: 'second', [key]: 'Shared label' },
    ],
  };
  const form = await mountTemplateForm(page, tag, {
    data,
    schema: {
      type: 'object',
      properties: {
        note: { type: 'string', title: 'Independent note' },
        payload: {
          type: ['array', 'string'],
          items: {
            type: 'object',
            properties: { id: { type: 'string' }, [key]: { type: 'string' } },
          },
        },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/note' },
        { type: 'Control', scope: '#/properties/payload' },
      ],
    },
  });
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const field = form.locator(`.jsonforms-${family}-mixed-detail-pane`).getByRole('textbox');
  const note = form.getByRole('textbox', { name: 'Independent note' });
  try {
    await tree.getByRole('button', { name: 'Show primitive values' }).click();
    await expandMixedTreeRow(tree, page, family, 'Item 0');
    await tree.getByText(key, { exact: true }).first().click();
    await field.waitFor();
    const replacement = { ...data, payload: data.payload.toReversed() };
    const noteInput = await note.elementHandle();
    await field.evaluate(
      (input, { next, noteInput }) => {
        const form = input.getRootNode().host;
        input.focus();
        input.value = 'Stale draft';
        input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        noteInput.value = 'Independent draft';
        noteInput.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        form.data = next;
      },
      { next: replacement, noteInput },
    );
    await noteInput.dispose();
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.payload[0]?.id === 'second',
      tag,
    );
    await field.press('Tab');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.note === 'Independent draft',
      tag,
    );
    assert.deepEqual(
      await form.evaluate((el) => el.latestData.payload),
      replacement.payload,
      `${tag} ${key}`,
    );
    assert.equal(await field.inputValue(), 'Shared label');

    await field.fill('Current edit');
    await settleFirstItemEdit(field, form, key, 'Current edit');
    assert.deepEqual(await form.evaluate((el) => el.latestData.payload[1]), data.payload[0]);

    await field.evaluate((input, key) => {
      const form = input.getRootNode().host;
      input.focus();
      input.value = 'Draft for retained row';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      const current = form.latestData;
      form.data = {
        ...current,
        payload: [...current.payload, { id: 'third', [key]: 'New row' }],
      };
    }, key);
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1).latestData?.payload.length === 3,
      tag,
    );
    await settleFirstItemEdit(field, form, key, 'Draft for retained row');
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMixedLayout(page, tag, localLayout) {
  const family = tag.split('-').at(-1);
  const form = await mountTree(page, tag, { presentation: true, localLayout });
  const input = form.getByRole('textbox', { name: 'Custom object title' });
  await input.waitFor();
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  assert.equal(await tree.count(), localLayout === 'tree' ? 1 : 0);
  assert.equal(await input.inputValue(), 'authored title');
  if (localLayout === 'tree') await testResponsiveSplit(page, form, input);
  await input.fill('edited title');
  await input.press('Tab');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1).treeData?.payload.title === 'edited title',
    tag,
  );
  assert.equal(await form.evaluate((element) => element.treeData.payload.a.b), 'nested value');

  await form.evaluate((element) => {
    element.config = {
      jsonformsExtended: { mixed: { structuredLayout: 'nested', collapsed: true } },
    };
  });
  await input.waitFor({ state: 'hidden' });
  await form.evaluate((element) => {
    element.addEventListener('ui-diagnostic', ({ detail }) => {
      element.collapseDiagnostic = (Array.isArray(detail) ? detail[0] : detail).code;
    });
    element.uischema = {
      ...element.uischema,
      options: { ...element.uischema.options, collapsed: 'false' },
    };
  });
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1)?.collapseDiagnostic === 'section.invalidCollapsed',
    tag,
  );
  await input.waitFor({ state: 'hidden' });
  await form.evaluate((element) => {
    element.uischema = {
      ...element.uischema,
      options: { ...element.uischema.options, collapsible: false },
    };
  });
  await input.waitFor();
  assert.equal(await input.inputValue(), 'edited title');
  await form.evaluate((element) => element.remove());
}

async function testAntdvMixedPanel(page, tag) {
  const form = await mountTree(page, tag);
  const panel = form.locator('.jsonforms-antdv-mixed-tree-panel');
  const selector = panel.getByRole('combobox', { name: 'Payload' });
  const header = panel.locator('.ant-collapse-header');
  const disclosure = panel.locator('.ant-collapse-expand-icon');
  const search = panel.getByPlaceholder('Search tree...');
  try {
    await search.fill('customer');
    await header.press('Space');
    await search.waitFor({ state: 'hidden' });
    assert.equal(await header.getAttribute('aria-expanded'), 'false');
    await selector.press('Enter');
    await selector.press('Escape');
    assert.equal(await header.getAttribute('aria-expanded'), 'false');

    const selectBox = await selector.boundingBox();
    const labelBox = await header.locator('label').boundingBox();
    const disclosureBox = await disclosure.boundingBox();
    assert.ok(selectBox.x + selectBox.width <= labelBox.x);
    assert.ok(labelBox.x + labelBox.width <= disclosureBox.x);

    await disclosure.click();
    await search.waitFor();
    assert.equal(await search.inputValue(), 'customer');
    await header.press('Enter');
    await search.waitFor({ state: 'hidden' });

    await form.evaluate((element) => {
      element.uischema = {
        ...element.uischema,
        options: { collapsible: false },
      };
    });
    await search.waitFor();
    assert.equal(await header.getAttribute('aria-expanded'), 'true');
    assert.equal(await disclosure.count(), 0);
    assert.ok(await selector.isEnabled());
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testAntdvTreeKeyboard(page, tag) {
  const form = await mountTree(page, tag);
  const search = form.getByRole('textbox', { name: 'Search tree...', exact: true });
  const tree = form.getByRole('tree');
  const root = tree.locator('[role="treeitem"][data-mixed-tree-root]');
  const customer = tree.getByRole('treeitem', { name: 'customer', exact: true });
  const keyboard = tree.getByRole('textbox', { name: 'for screen reader' });
  try {
    await customer.waitFor();
    assert.equal(await root.getAttribute('aria-selected'), 'true');
    assert.equal(await root.getAttribute('aria-expanded'), 'true');

    await keyboard.press('ArrowLeft');
    assert.equal(await root.getAttribute('aria-expanded'), 'false');
    await customer.waitFor({ state: 'hidden' });
    await keyboard.press('ArrowRight');
    await customer.waitFor();
    assert.equal(await root.getAttribute('aria-expanded'), 'true');

    await search.fill('customer');
    await customer.waitFor();
    await keyboard.press('ArrowDown');
    await keyboard.press('Enter');
    await assertSelectedChild(root, customer);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testTreeKeyboard(page, tag) {
  const form = await mountTree(page, tag);
  const tree = form.getByRole('tree', { name: 'Value structure' });
  const root = tree.locator('[role="treeitem"][data-mixed-tree-root]');
  const customer = tree.getByRole('treeitem', { name: 'customer', exact: true });
  const focused = tree.locator('[role="treeitem"]:focus');
  try {
    await root.waitFor();
    assert.equal(await root.getAttribute('aria-selected'), 'true');
    await root.press('ArrowLeft');
    assert.equal(await root.getAttribute('aria-expanded'), 'false');
    await customer.waitFor({ state: 'hidden' });

    await form.evaluate((element) => (element.rtl = true));
    await root.press('ArrowLeft');
    await customer.waitFor();
    assert.equal(await root.getAttribute('aria-expanded'), 'true');

    await form.getByRole('textbox', { name: 'Search tree...', exact: true }).fill('customer');
    await root.press('ArrowDown');
    await focused.and(customer).waitFor();
    assert.equal(await customer.getAttribute('aria-expanded'), null);
    await focused.press('Enter');
    await assertSelectedChild(root, customer);
    await customer.press('ArrowRight');
    await focused.and(root).waitFor();
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function assertSelectedChild(root, child) {
  assert.equal(await child.getAttribute('aria-selected'), 'true');
  assert.equal(await child.getAttribute('aria-level'), '2');
  assert.equal(await root.getAttribute('aria-selected'), 'false');
}

async function testShadcnDisclosure(page, tag) {
  const form = await mountTree(page, tag);
  try {
    await form.evaluate((element) => {
      element.translations = {
        en: {
          'mixed.collapseEditor': 'Hide value workspace',
          'mixed.expandEditor': 'Show value workspace',
        },
      };
    });
    const search = form.getByRole('textbox', { name: 'Search tree...', exact: true });
    const collapse = form.getByRole('button', { name: 'Hide value workspace', exact: true });
    const expand = form.getByRole('button', { name: 'Show value workspace', exact: true });
    await search.fill('customer');
    await collapse.press('Space');
    await search.waitFor({ state: 'hidden' });
    assert.equal(await expand.getAttribute('aria-expanded'), 'false');
    await expand.press('Enter');
    assert.equal(await search.inputValue(), 'customer');
    assert.equal(await collapse.getAttribute('aria-expanded'), 'true');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testVuetifyMixedPanel(page, tag) {
  const form = await mountTree(page, tag);
  const header = form.locator('.jsonforms-vuetify-mixed-header');
  const selector = header.getByRole('combobox', { name: 'Payload', exact: true });
  const toggle = (name) => header.getByRole('button', { name: `${name} editor`, exact: true });
  const search = form.getByPlaceholder('Search tree...');
  try {
    await search.fill('customer');
    const selectBox = await selector.boundingBox();
    const labelBox = await header.locator('label').boundingBox();
    const disclosureBox = await toggle('Collapse').boundingBox();
    assert.ok(selectBox.x + selectBox.width <= labelBox.x);
    assert.ok(labelBox.x + labelBox.width <= disclosureBox.x);

    await toggle('Collapse').press('Space');
    await search.waitFor({ state: 'hidden' });
    await selector.press('Enter');
    await page.getByRole('option', { name: 'string', exact: true }).waitFor();
    await selector.press('Escape');
    assert.equal(await toggle('Expand').getAttribute('aria-expanded'), 'false');

    await toggle('Expand').press('Enter');
    await search.waitFor();
    assert.equal(await search.inputValue(), 'customer');
    await form.evaluate((element) => {
      element.uischema = { ...element.uischema, options: { collapsible: false } };
      element.readonly = true;
    });
    await toggle('Collapse').waitFor({ state: 'detached' });
    assert.ok(await search.isVisible());
    assert.equal(await search.inputValue(), 'customer');
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function testResponsiveSplit(page, form, input) {
  const divider = form.getByRole('separator', { name: 'Resize tree pane' });
  const tree = form.locator('[data-mixed-pane="tree"]');
  const detail = form.locator('[data-mixed-pane="detail"]');
  await divider.waitFor();
  assert.equal(
    await divider.evaluate((element) => {
      const id = element.getAttribute('aria-controls');
      const pane = id && element.getRootNode().getElementById(id);
      const tree = '[data-mixed-pane="tree"]';
      return Boolean(pane && (pane.matches(tree) || pane.querySelector(tree)));
    }),
    true,
  );
  const before = await tree.boundingBox();
  await divider.press('ArrowRight');
  await waitForWiderTree(page, tree, before.width);

  await form.evaluate((element) => (element.rtl = true));
  const rtlTree = await tree.boundingBox();
  assert.ok(rtlTree.x > (await detail.boundingBox()).x);
  await divider.press('ArrowLeft');
  await waitForWiderTree(page, tree, rtlTree.width);

  await divider.hover();
  const resized = await tree.boundingBox();
  const handle = await divider.boundingBox();
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 5 });
  await page.mouse.up();
  await waitForWiderTree(page, tree, resized.width);

  await form.evaluate((element) => (element.rtl = false));
  const viewport = page.viewportSize();
  await page.setViewportSize({ ...viewport, width: 560 });
  try {
    await divider.waitFor({ state: 'hidden' });
    assert.equal(await input.isVisible(), true);
  } finally {
    await page.setViewportSize(viewport);
  }
}

async function waitForWiderTree(page, tree, width) {
  const pane = await tree.elementHandle();
  try {
    await page.waitForFunction(
      ({ pane, width }) => pane.getBoundingClientRect().width > width + 1,
      { pane, width },
    );
  } finally {
    await pane.dispose();
  }
}

async function mountTree(page, tag, { presentation = false, localLayout } = {}) {
  await page.evaluate(
    ({ tag, presentation, localLayout }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'object',
        definitions: {
          literal: {
            type: 'string',
            not: { $ref: '#/definitions/shortLowercase' },
          },
          shortLowercase: { type: 'string', maxLength: 4, pattern: '^[a-z]' },
        },
        properties: {
          payload: {
            type: ['object', 'string'],
            properties: {
              'a.b': { $ref: '#/definitions/literal' },
              title: { type: 'string' },
              a: { type: 'object', properties: { b: { type: 'string' } } },
            },
          },
        },
      };
      form.uischema = { type: 'Control', scope: '#/properties/payload' };
      form.data = {
        payload: {
          customer: { flag: true },
          'a.b': 'literal value',
          title: 'authored title',
          a: { b: 'nested value' },
        },
      };
      if (presentation) {
        // The literal-key case has a read-only aggregate form. Keep this fixture's aggregate editable.
        delete form.schema.properties.payload.properties['a.b'];
        delete form.data.payload['a.b'];
        form.config = { jsonformsExtended: { mixed: { structuredLayout: 'nested' } } };
        form.uischema.options = {
          structuredLayout: localLayout,
          'object-detail': {
            type: 'VerticalLayout',
            elements: [
              { type: 'Control', scope: '#/properties/title', label: 'Custom object title' },
            ],
          },
        };
      }
      form.addEventListener('change', ({ detail }) => {
        const [change] = Array.isArray(detail) ? detail : [detail];
        form.treeData = change.data;
      });
      document.body.append(form);
    },
    { tag, presentation, localLayout },
  );
  return page.locator(tag).last();
}

export async function testMixedTreePropertyNames(page, tag) {
  await page.evaluate((tag) => {
    const form = document.createElement(tag);
    form.schema = {
      type: ['object', 'null'],
      definitions: { name: { pattern: '^[^!]*$' } },
      properties: {
        reserved: { type: 'string' },
        nested: { type: 'object', properties: { key: { type: 'string' } } },
      },
      propertyNames: { $ref: '#/definitions/name' },
      patternProperties: {
        '^metric_': { type: 'number', minimum: 0 },
        _total$: { maximum: 10 },
      },
      additionalProperties: { type: 'string' },
    };
    form.uischema = {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#', options: { allowEmptyPropertyNames: false } },
        { type: 'Button', action: 'readTree', label: 'Read tree' },
      ],
    };
    form.config = { allowEmptyPropertyNames: true };
    form.data = { draft: 'five', nested: { key: 'keep' }, 'nested.key': 'literal' };
    form.addEventListener('change', ({ detail }) => {
      const [change] = Array.isArray(detail) ? detail : [detail];
      form.treeData = change.data;
    });
    form.addEventListener('handle-action', ({ detail }) => {
      const [action] = Array.isArray(detail) ? detail : [detail];
      form.readTreeSnapshot = action.context.data;
    });
    form.addEventListener('validity-change', ({ detail }) => {
      const [validity] = Array.isArray(detail) ? detail : [detail];
      form.treePending = validity.pending;
    });
    document.body.append(form);
  }, tag);

  const form = page.locator(tag).last();
  const { family, tree, detail, row } = mixedTreeDetail(page, form, tag);
  const rename = (name) => row(name).getByRole('button', { name: 'Rename', exact: true }).click();
  const renameClass = `.jsonforms-${family}-mixed-rename-input`;
  const editor = tree.locator(`input${renameClass}, ${renameClass} input`);
  const read = form.getByRole('button', { name: 'Read tree', exact: true });
  const enterName = async (name) => {
    await editor.fill(name);
    await editor.press('Enter');
  };

  await tree.getByRole('button', { name: 'Show primitive values' }).click();
  await rename('draft');
  await editor.fill('not!allowed');
  assert.equal(await form.evaluate((element) => element.treePending), true);
  await read.evaluate((element) => element.click());
  await tree.getByText(/must match pattern/).waitFor();
  assert.equal(await form.evaluate((element) => element.readTreeSnapshot), undefined);
  await enterName('');
  await tree.getByText('Enter a property name.', { exact: true }).waitFor();
  await enterName('reserved');
  await tree.getByText('This property name is already defined.', { exact: true }).waitFor();
  await enterName('not!allowed');
  await tree.getByText(/must match pattern/).waitFor();
  await editor.fill('metric_total');
  await read.evaluate((element) => element.click());
  await waitForTreeValue(page, tag, 'metric_total', 'five');
  await page.waitForFunction(
    (tag) => [...document.querySelectorAll(tag)].at(-1)?.readTreeSnapshot,
    tag,
  );
  assert.deepEqual(await form.evaluate((element) => element.readTreeSnapshot), {
    metric_total: 'five',
    nested: { key: 'keep' },
    'nested.key': 'literal',
  });
  assert.equal(await form.evaluate((element) => element.treePending), false);
  const numeric = detail.getByLabel('metric_total', { exact: true });
  const hint = detail.getByRole('button', { name: 'Stored value', exact: true });
  await hint.hover();
  await page
    .locator('[role="tooltip"], [data-slot="tooltip-content"]')
    .filter({ hasText: /^"five"$/, visible: true })
    .first()
    .waitFor();
  assert.equal(await numeric.getAttribute('aria-invalid'), 'true');
  await numeric.fill('11');
  await detail.getByText('Enter a value no greater than 10.', { exact: true }).waitFor();
  assert.equal(await form.evaluate((element) => element.treeData.metric_total), 'five');
  await numeric.fill('7');
  await waitForTreeValue(page, tag, 'metric_total', 7);
  await hint.waitFor({ state: 'detached' });

  await form.evaluate((element) => {
    const [control, read] = element.uischema.elements;
    element.uischema = { ...element.uischema, elements: [{ ...control, options: {} }, read] };
  });
  await rename('nested.key');
  await enterName('');
  await waitForTreeValue(page, tag, '', 'literal');
  const literal = detail.getByRole('textbox');
  await literal.fill('edited');
  await literal.press('Tab');
  await waitForTreeValue(page, tag, '', 'edited');
  assert.deepEqual(await form.evaluate((element) => element.treeData), {
    '': 'edited',
    metric_total: 7,
    nested: { key: 'keep' },
  });
  await rename('""');
  await enterName(literalTree.keys[2]);
  await waitForTreeValue(page, tag, literalTree.keys[2], 'edited');
  assert.deepEqual(await form.evaluate((element) => element.treeData), {
    [literalTree.keys[2]]: 'edited',
    metric_total: 7,
    nested: { key: 'keep' },
  });
  await form.evaluate((element) => element.remove());
}

function mixedTreeDetail(page, form, tag) {
  const family = tag.split('-').at(-1);
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  const detail = form.locator(`.jsonforms-${family}-mixed-detail-pane`);
  const row = (name) =>
    tree
      .locator(mixedTreeRowSelector(family))
      .filter({ has: page.getByText(name, { exact: true }) });
  const select = (name) => row(name).getByText(name, { exact: true }).click();
  const current = () => form.evaluate((el) => el.latestData);
  return { family, tree, detail, row, select, current };
}

async function testMixedTreeConjunctiveProperties(page, tag) {
  const data = { account: { 'metric.total': 5, 'metric.locked': 7, note: 'Original' } };
  const form = await mountTemplateForm(page, tag, {
    data,
    uischema: { type: 'Control', scope: '#' },
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: ['object', 'null'],
      properties: {
        account: {
          $ref: '#/$defs/fields',
          allOf: [{ $ref: '#/$defs/limits' }],
          propertyNames: { pattern: '^[^!]*$' },
        },
      },
      $defs: {
        fields: {
          type: 'object',
          properties: {
            'metric.total': { type: 'number', minimum: 2 },
            'metric.locked': { type: 'number' },
          },
          required: ['metric.total'],
        },
        limits: {
          patternProperties: { '^metric': { maximum: 10 }, locked$: { readOnly: true } },
          minProperties: 3,
        },
      },
    },
  });
  const { family, tree, detail, row, select, current } = mixedTreeDetail(page, form, tag);
  try {
    await tree.getByRole('button', { name: 'Show primitive values' }).click();
    await expandMixedTreeRow(tree, page, family, 'account');
    await select('metric.total');
    assert.equal(await row('metric.total').getByRole('button', { name: 'Rename' }).count(), 0);
    assert.equal(await row('metric.total').getByRole('button', { name: 'Delete' }).count(), 0);
    const total = detail.getByLabel('metric.total', { exact: true });
    await total.fill('11');
    await detail.getByText('Enter a value no greater than 10.', { exact: true }).waitFor();
    await total.fill('1');
    await detail.getByText('Enter a value of at least 2.', { exact: true }).waitFor();
    assert.deepEqual(await current(), data);
    await total.fill('6');
    await page.waitForFunction(
      (tag) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.account?.['metric.total'] === 6,
      tag,
    );
    await select('metric.locked');
    const locked = detail.getByLabel('metric.locked', { exact: true });
    assert.equal(await locked.inputValue(), '7');
    assert.equal(await locked.evaluate((el) => el.disabled || el.readOnly), true);
    assert.equal(await row('note').getByRole('button', { name: 'Delete' }).count(), 0);
    await row('note').getByRole('button', { name: 'Rename', exact: true }).click();
    const renameClass = `.jsonforms-${family}-mixed-rename-input`;
    const editor = tree.locator(`input${renameClass}, ${renameClass} input`);
    await editor.fill('not!allowed');
    await editor.press('Enter');
    await tree.getByText(/must match pattern/).waitFor();
    assert.deepEqual(await current(), { account: { ...data.account, 'metric.total': 6 } });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function waitForTreeValue(page, tag, key, value) {
  await page.waitForFunction(
    ({ tag, key, value }) => [...document.querySelectorAll(tag)].at(-1)?.treeData?.[key] === value,
    { tag, key, value },
  );
}

async function testSelectedValueClearing(page, tag) {
  const data = {
    textNote: 'Note',
    'text.literal': 'Literal',
    qty: 5,
    'qty.literal': 8,
    active: true,
    mixed: 'Mode',
    declared: 'Ordinary',
    list: [3],
  };
  const form = await mountTemplateForm(page, tag, {
    data,
    uischema: { type: 'Control', scope: '#' },
    schema: {
      type: ['object', 'null'],
      properties: {
        declared: { type: 'string' },
        list: { type: 'array', items: { type: 'number' } },
      },
      patternProperties: {
        '^text': { type: 'string', minLength: 1 },
        '^qty': { type: 'number', minimum: 2 },
        '^active$': { type: 'boolean' },
        '^mixed$': { type: ['string', 'number'] },
      },
    },
  });
  const { family, tree, detail, row, select, current } = mixedTreeDetail(page, form, tag);
  const waitForValue = (name, value) =>
    page.waitForFunction(
      ({ tag, name, value }) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.[name] === value,
      { tag, name, value },
    );
  try {
    await tree.getByRole('button', { name: 'Show primitive values' }).click();
    await select('qty');
    const qty = detail.getByLabel('qty', { exact: true });
    await qty.fill('');
    await detail.getByText('Enter a complete number.', { exact: true }).waitFor();
    assert.equal(await qty.inputValue(), '');
    assert.deepEqual(await current(), data);
    await qty.fill('6');
    await waitForValue('qty', 6);

    await select('textNote');
    const note = detail.getByRole('textbox', { name: 'textNote', exact: true });
    await note.fill('');
    await note.press('Tab');
    await waitForValue('textNote', '');
    await row('textNote').getByText('textNote', { exact: true }).waitFor();
    assert.ok(
      (await form.evaluate((el) => el.latestErrors)).some(
        (error) => error.keyword === 'minLength' && error.instancePath === '/textNote',
      ),
    );

    await select('text.literal');
    const literal = detail.getByRole('textbox', { name: 'text.literal', exact: true });
    await literal.focus();
    await detail.getByRole('button', { name: 'Clear value', exact: true }).click();
    await waitForValue('text.literal', '');
    assert.equal(await literal.inputValue(), '');

    await select('qty.literal');
    const literalNumber = detail.getByLabel('qty.literal', { exact: true });
    await literalNumber.fill('');
    await detail.getByText('Enter a complete number.', { exact: true }).waitFor();
    assert.equal((await current())['qty.literal'], 8);
    await literalNumber.fill('9');
    await waitForValue('qty.literal', 9);

    await select('active');
    await detail.getByRole('checkbox').or(detail.getByRole('switch')).focus();
    await detail.locator('[data-jsonforms-primitive-clear]').click();
    await waitForValue('active', false);
    await select('mixed');
    const mixed = detail.getByRole('textbox');
    await mixed.focus();
    assert.equal(
      await detail
        .locator('.jsonforms-mixed-type-selector-clear, .v-select .v-field__clearable')
        .count(),
      0,
    );
    assert.equal(await detail.getByRole('button', { name: 'Clear value', exact: true }).count(), 1);
    await detail.getByRole('button', { name: 'Clear value', exact: true }).click();
    await waitForValue('mixed', '');

    await expandMixedTreeRow(tree, page, family, 'list');
    await select('Item 0');
    const item = detail.locator('input:not([role="combobox"]):visible');
    await item.fill('');
    await detail.getByText('Enter a complete number.', { exact: true }).waitFor();
    assert.deepEqual((await current()).list, [3]);
    await item.fill('4');
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.list?.[0] === 4,
      tag,
    );

    await select('declared');
    const declared = detail.getByRole('textbox');
    await declared.fill('');
    await row('declared').waitFor({ state: 'hidden' });
    assert.deepEqual(await current(), {
      textNote: '',
      'text.literal': '',
      qty: 6,
      'qty.literal': 9,
      active: false,
      mixed: '',
      list: [4],
    });
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMixedTreeImportedName(page, tag) {
  const data = { 'a.b/x': 42 };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: ['object', 'null'],
      propertyNames: { allOf: [{ minLength: 8 }, { pattern: '^[a-z]' }] },
      additionalProperties: { type: 'integer' },
    },
    uischema: { type: 'Control', scope: '#' },
    data,
    translations: {
      en: {
        'error.minLength': 'Enter at least {limit} characters for this key.',
        'error.pattern': 'Start the property name with a lowercase letter.',
      },
      bg: { 'error.minLength': 'Въведете поне {limit} знака.' },
    },
  });
  const family = tag.split('-').at(-1);
  const tree = form.locator(`.jsonforms-${family}-mixed-tree-pane`);
  await tree.getByRole('button', { name: 'Show primitive values' }).click();
  const row = tree.locator(mixedTreeRowSelector(family)).filter({
    has: page.getByText('a.b/x', { exact: true }),
  });
  const marker = row.locator('[data-property-name-error]');
  await marker.waitFor();
  assert.equal(
    await marker.getAttribute('aria-label'),
    '"a.b/x": Enter at least 8 characters for this key.',
  );
  const tooltip =
    family === 'shadcn' ? page.locator('[data-slot="tooltip-content"]') : page.getByRole('tooltip');
  const warning = tooltip
    .filter({ hasText: 'Enter at least 8 characters for this key.' })
    .and(page.locator(':visible'))
    .first();
  await marker.hover();
  try {
    await warning.waitFor({ timeout: 1500 });
  } catch (error) {
    // Opening the tree can restore focus and scroll its marker out from under the pointer.
    if (await marker.evaluate((element) => element.matches(':hover'))) throw error;
    await marker.hover();
    await warning.waitFor();
  }
  await row.getByRole('button', { name: 'Rename', exact: true }).click();
  const editor = tree.getByRole('textbox', { name: 'Rename', exact: true });
  await tree.getByText('Enter at least 8 characters for this key.', { exact: true }).waitFor();
  await editor.fill('123456789');
  await tree
    .getByText('Start the property name with a lowercase letter.', { exact: true })
    .waitFor();
  await editor.press('Enter');
  assert.deepEqual(await form.evaluate((el) => el.latestData), data);

  await form.evaluate((el) => {
    el.uischema = {
      ...el.uischema,
      rule: { effect: 'HIDE', condition: { scope: '#', schema: { type: 'object' } } },
    };
  });
  await tree.waitFor({ state: 'hidden' });
  await form.evaluate((el) => {
    el.uischema = { type: 'Control', scope: '#' };
  });
  await tree.waitFor();
  assert.equal(await editor.count(), 0);
  await marker.waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData), data);

  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await row.getByRole('img', { name: '"a.b/x": Въведете поне 8 знака.', exact: true }).waitFor();
  await row.getByRole('button', { name: 'Rename', exact: true }).click();
  await editor.fill('a.b/fixed');
  await editor.press('Enter');
  await tree.getByText('a.b/fixed', { exact: true }).waitFor();
  assert.equal(await tree.locator('[data-property-name-error]').count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.latestData), { 'a.b/fixed': 42 });
  await form.evaluate((el) => el.remove());
}
