import { selectTableRow, tableRowDelete } from './table-row-removal.mjs';
import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/schema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/array-controls/data.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/uischema.json' with { type: 'json' };
import { changeCollectionPageSize } from './collection-pager.mjs';
import { selectOneOf } from './oneof-select.mjs';
import { mountTemplateForm } from './template-composition.mjs';
import { watchReadAction } from './text.mjs';

function publishedControl(name) {
  return uischema.elements
    .find(({ type }) => type === 'Categorization')
    .elements.flatMap(({ elements }) => elements)
    .find(({ scope }) => scope === `#/properties/${name}`);
}

async function mount(page, tag, name, inputs = {}) {
  const options = { ...publishedControl(name).options, ...inputs.options };
  await page.evaluate(
    ({ tag, schema, data, control, options, inputs }) => {
      const element = Object.assign(document.createElement(tag), {
        schema: {
          ...schema,
          ...inputs.schema,
          properties: { ...schema.properties, ...inputs.properties },
        },
        data: { ...data, ...inputs.data },
        uischema: { ...control, options },
        additionalErrors: inputs.errors ?? [],
        translations: inputs.translations ?? {},
      });
      if (options.variant === 'ag-grid') {
        element.uischema.options.agGridOptions = {
          ...options.agGridOptions,
          onFirstDataRendered: ({ api }) => {
            element.panelGrid = api;
          },
        };
      }
      element.addEventListener('change', ({ detail }) => {
        element.panelData = (Array.isArray(detail) ? detail[0] : detail).data;
      });
      document.body.append(element);
    },
    { tag, schema, data, control: publishedControl(name), options, inputs },
  );
  return page.locator(tag).last();
}

const toggle = (form) => form.locator('[data-array-panel-toggle]');
const body = (form) => form.locator('[data-array-panel-body]').first();
const cleanup = (form) => form.evaluate((el) => el.remove());

async function press(form, expanded) {
  const button = toggle(form).first();
  await button.press('Enter');
  await body(form).waitFor({ state: expanded ? 'visible' : 'hidden' });
  assert.equal(await button.getAttribute('aria-expanded'), String(expanded));
  assert.equal(await button.getAttribute('aria-controls'), await body(form).getAttribute('id'));
  const label = await button.getAttribute('aria-label');
  assert.match(label, expanded ? /^Collapse .+/ : /^Expand .+/);
  assert.equal(await button.getAttribute('title'), label);
}

async function hideItemAvatars(form) {
  const marker = form.locator('[data-array-item-avatar]').first();
  await marker.waitFor();
  assert.equal((await marker.textContent()).trim(), '1');
  await form.evaluate((element) => (element.config = { ...element.config, hideAvatar: true }));
  await marker.waitFor({ state: 'detached' });
}

async function testTable(page, tag) {
  const sessions = Array.from({ length: 6 }, (_, index) => ({
    ...data.sessions[index % 2],
    title: `Published session ${index + 1}`,
  }));
  const form = await mount(page, tag, 'sessions', {
    options: { collapsed: true, pagination: { pageSize: 2 } },
    properties: { sessions: { ...schema.properties.sessions, minItems: 7, maxItems: 10 } },
    data: { sessions },
    errors: [
      {
        instancePath: '/sessions/4/title',
        keyword: 'host',
        schemaPath: '#/title',
        params: {},
        message: 'Review this session',
      },
    ],
  });
  await toggle(form).waitFor();
  assert.equal(await toggle(form).getAttribute('aria-expanded'), 'false');
  await body(form).waitFor({ state: 'hidden' });
  await form.getByRole('button', { name: /^Add/ }).waitFor();
  const feedback = form.locator('.jsonforms-collection-feedback').first();
  assert.equal(
    await feedback.locator(':scope > :first-child').getAttribute('class'),
    'jsonforms-container-own-errors',
  );
  assert.equal(
    (await feedback.locator('[data-validation-kind="collection"]').textContent()).trim(),
    'Some items contain errors.',
  );
  await feedback.getByRole('button', { name: 'Go to first error' }).click();

  const row = form.locator('[data-array-table-row="4"]');
  await row.waitFor();
  assert.equal(await toggle(form).getAttribute('aria-expanded'), 'true');
  assert.equal(await row.evaluate((el) => el.getRootNode().activeElement === el), true);
  const title = row.locator('input:not([type="checkbox"])').first();
  assert.equal(await title.inputValue(), 'Published session 5');
  await title.evaluate((el) => {
    el.dataset.testRetained = 'true';
  });
  await press(form, false);
  assert.equal(await title.getAttribute('data-test-retained'), 'true');

  await form.evaluate((el) => {
    el.config = { ...el.config, unrelated: true };
  });
  assert.equal(await toggle(form).getAttribute('aria-expanded'), 'false');
  await form.evaluate((el) => {
    el.data = { ...el.data, unrelated: 'host update' };
  });
  assert.equal(await toggle(form).getAttribute('aria-expanded'), 'false');
  await press(form, true);
  assert.equal(await title.getAttribute('data-test-retained'), 'true');
  assert.equal(await title.inputValue(), 'Published session 5');
  await press(form, false);
  await form.getByRole('button', { name: /^Add/ }).click();
  await form.locator('[data-array-table-row="6"]').waitFor();
  assert.equal(await toggle(form).getAttribute('aria-expanded'), 'true');
  await cleanup(form);
}

async function testExpandable(page, tag) {
  const form = await mount(page, tag, 'announcements', { options: { showSortButtons: true } });
  await toggle(form).waitFor();
  await body(form).waitFor({ state: 'hidden' });
  await press(form, true);
  const item = form.locator('[data-array-item="0"]').first();
  await item.waitFor();
  if (tag.endsWith('-shadcn')) {
    assert.ok(
      await item.evaluate((node) =>
        node
          .closest('[data-slot="accordion-item"]')
          .classList.contains('jsonforms-shadcn-array-list-item'),
      ),
    );
  }
  assert.equal(await item.locator('[data-array-item-avatar]').count(), 0);
  const editor = form.getByRole('textbox', { name: 'Text', exact: true });
  assert.equal(await editor.filter({ visible: true }).count(), 0);
  await item.click();
  await editor.filter({ visible: true }).evaluate((el) => {
    el.dataset.testExpandedItem = 'true';
  });
  const retained = form.locator('[data-test-expanded-item="true"]');
  await press(form, false);
  assert.equal(await retained.count(), 1);
  await press(form, true);
  assert.equal(await retained.inputValue(), data.announcements[0].text);
  await form
    .getByRole('button', { name: /move.*down/i })
    .first()
    .click();
  await page.waitForFunction(
    ({ tag, text }) => {
      const form = [...document.querySelectorAll(tag)].at(-1);
      return form.panelData?.announcements?.[1]?.text === text;
    },
    { tag, text: data.announcements[0].text },
  );
  await retained.waitFor({ state: 'hidden' });
  const visibleEditor = editor.filter({ visible: true });
  assert.equal(await visibleEditor.inputValue(), data.announcements[0].text);
  await form
    .getByRole('button', { name: /^(remove|delete)/i })
    .last()
    .click();
  const dialog = form.getByRole('dialog', { name: 'Delete row?' });
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await visibleEditor.inputValue(), data.announcements[0].text);
  await cleanup(form);
}

async function testList(page, tag) {
  const form = await mount(page, tag, 'sponsors', { options: { showSortButtons: true } });
  await hideItemAvatars(form);
  const target = form.getByText(data.sponsors[1].name, { exact: true }).first();
  if (tag.endsWith('-vuetify')) await target.click();
  else await form.getByRole('button', { name: data.sponsors[1].name, exact: true }).press('Enter');
  const name = form.getByRole('textbox', { name: 'Name', exact: true });
  await name.waitFor();
  assert.equal(await name.inputValue(), data.sponsors[1].name);
  await name.evaluate((el) => {
    el.dataset.testSelected = 'true';
  });
  await press(form, false);
  await press(form, true);
  assert.equal(await name.getAttribute('data-test-selected'), 'true');
  assert.equal(await name.inputValue(), data.sponsors[1].name);
  await form
    .getByRole('button', { name: /move.*up/i })
    .last()
    .click();
  assert.deepEqual(
    await form.evaluate((el) => el.panelData.sponsors),
    [...data.sponsors].reverse(),
  );
  assert.equal(await name.inputValue(), data.sponsors[1].name);
  await deleteListRow(form, 1);
  assert.deepEqual(await form.evaluate((el) => el.panelData.sponsors), [data.sponsors[1]]);
  assert.equal(await name.inputValue(), data.sponsors[1].name);
  await deleteListRow(form, 0);
  await name.waitFor({ state: 'hidden' });
  await form.getByRole('button', { name: /^Add/ }).click();
  await name.waitFor();
  await cleanup(form);
}

async function deleteListRow(form, index) {
  await form
    .getByRole('button', { name: /^(remove|delete)/i })
    .nth(index)
    .click();
  const dialog = form.getByRole('dialog', { name: 'Delete row?' });
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

async function testListResize(page, tag) {
  const form = await mount(page, tag, 'sponsors');
  const divider = form.getByRole('separator', { name: 'Resize list and details' });
  await divider.waitFor();
  await form.getByText(data.sponsors[1].name, { exact: true }).first().click();
  const editor = form.getByRole('textbox', { name: 'Name', exact: true });
  await editor.evaluate((element) => {
    element.dataset.testResizedList = '';
  });
  const retainedEditor = form.locator('[data-test-resized-list]');
  const value = 'Sponsor name during resize';
  await editor.fill(value);
  const initial = Number(await divider.getAttribute('aria-valuenow'));
  await divider.press('ArrowRight');
  const wider = Number(await divider.getAttribute('aria-valuenow'));
  assert.ok(wider > initial);
  await divider.hover();
  const { x, y, width, height } = await divider.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 64, y + height / 2, { steps: 6 });
  await page.mouse.up();
  const size = Number(await divider.getAttribute('aria-valuenow'));
  assert.ok(size > wider, `Expected the pointer drag to increase ${wider}%, received ${size}%`);
  assert.equal(await retainedEditor.inputValue(), value);
  assert.equal(await form.evaluate((el) => el.panelData.sponsors[1].name), value);

  await form.evaluate((el) => {
    el.style.display = 'block';
    el.style.width = '460px';
    el.readonly = true;
  });
  await divider.waitFor({ state: 'hidden' });
  assert.equal(await retainedEditor.inputValue(), value);
  await form.evaluate((el) => {
    el.style.width = '';
  });
  await divider.waitFor();
  assert.equal(Number(await divider.getAttribute('aria-valuenow')), size);
  assert.equal(await retainedEditor.isEditable(), false);
  await divider.press('Home');
  assert.equal(
    await divider.getAttribute('aria-valuenow'),
    await divider.getAttribute('aria-valuemin'),
  );
  await cleanup(form);
}

async function testListOverflow(page, tag) {
  const longName = 'Northwind Construction and Industrial Supply '.repeat(12).trim();
  const sponsors = Array.from({ length: 16 }, (_, index) => ({
    ...data.sponsors[0],
    name: `Sponsor ${index + 1}`,
  }));
  const form = await mount(page, tag, 'sponsors', {
    options: { pagination: { pageSize: 16 } },
    data: { sponsors: sponsors.slice(0, 1) },
  });
  const family = tag.split('-').at(-1);
  const navigation = form.locator(
    family === 'vuetify' ? '.v-virtual-scroll' : `.jsonforms-${family}-list-with-detail-list`,
  );
  const first = form.locator('[data-array-item="0"]');
  const divider = form.getByRole('separator', { name: 'Resize list and details' });
  try {
    await form.evaluate((element) => {
      element.style.display = 'block';
      element.style.width = '840px';
    });
    await first.waitFor();
    const shortHeight = await navigation.evaluate((element) => element.clientHeight);
    assert.ok(shortHeight > 0 && shortHeight < 120, `${tag} keeps a short list compact`);
    await form.evaluate(
      (element, sponsors) => (element.data = { ...element.data, sponsors }),
      sponsors,
    );
    await first.click();
    const editor = form.getByRole('textbox', { name: 'Name', exact: true });
    await editor.fill(longName);
    await editor.press('Tab');

    const label = first.getByText(longName, { exact: true });
    await label.waitFor();
    const initialWidth = await assertBoundedListLabel(label, navigation, tag);
    const row = first.locator(
      'xpath=ancestor::*[self::li or @role="listitem" or contains(concat(" ", normalize-space(@class), " "), " v-list-item ")][1]',
    );
    const remove = await row.getByRole('button', { name: /^(remove|delete)/i }).boundingBox();
    const pane = await navigation.boundingBox();
    assert.ok(
      remove.x + remove.width <= pane.x + pane.width + 1,
      `${tag} keeps the Remove button in view`,
    );
    await divider.press('ArrowRight');
    assert.ok((await assertBoundedListLabel(label, navigation, tag)) > initialWidth);

    await navigation.hover();
    await page.mouse.wheel(0, 800);
    const handle = await navigation.elementHandle();
    try {
      await page.waitForFunction((element) => element.scrollTop > 0, handle);
    } finally {
      await handle.dispose();
    }
    assert.equal(await editor.inputValue(), longName);
  } finally {
    await cleanup(form);
  }
}

async function assertBoundedListLabel(label, navigation, tag) {
  const text = await label.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      width: element.clientWidth,
      scrollWidth: element.scrollWidth,
      overflow: style.textOverflow,
      wrap: style.whiteSpace,
    };
  });
  const pane = await navigation.evaluate((element) => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  assert.ok(
    text.width > 0 && text.scrollWidth > text.width,
    `${tag} truncates the long label: ${JSON.stringify({ text, pane })}`,
  );
  assert.equal(text.overflow, 'ellipsis');
  assert.equal(text.wrap, 'nowrap');
  assert.ok(pane.scrollWidth <= pane.width + 1, `${tag} keeps long labels from widening the list`);
  assert.ok(pane.scrollHeight > pane.height && pane.height <= 400, `${tag} bounds the list height`);
  return text.width;
}

async function testGrid(page, tag) {
  const form = await mount(page, tag, 'tickets', { options: { collapsed: true } });
  await toggle(form).waitFor();
  await body(form).waitFor({ state: 'hidden' });
  await press(form, true);
  await page.waitForFunction((tag) => [...document.querySelectorAll(tag)].at(-1)?.panelGrid, tag);
  await form.evaluate((el) => {
    el.panelGrid.applyColumnState({ state: [{ colId: 'code', sort: 'desc' }] });
    el.panelGrid.getDisplayedRowAtIndex(0).setSelected(true);
  });
  const first = await form.evaluate((el) => {
    const code = el.panelGrid.getDisplayedRowAtIndex(0).data.code;
    el.panelGrid.setGridOption('quickFilterText', code);
    return code;
  });
  await press(form, false);
  await press(form, true);
  assert.equal(
    await form.evaluate((el) => el.panelGrid.getDisplayedRowAtIndex(0).data.code),
    first,
  );
  assert.equal(await form.evaluate((el) => el.panelGrid.getSelectedRows()[0].code), first);
  assert.equal(await form.evaluate((el) => el.panelGrid.getGridOption('quickFilterText')), first);

  const index = data.tickets.findIndex(({ code }) => code !== first);
  assert.ok(index >= 0);
  await form.evaluate((el, index) => {
    el.additionalErrors = [
      {
        instancePath: `/tickets/${index}/code`,
        keyword: 'host',
        schemaPath: '#/code',
        params: {},
        message: 'Review the filtered ticket',
      },
    ];
  }, index);
  await press(form, false);
  await form.getByRole('button', { name: 'Go to first error' }).click();
  await body(form).waitFor({ state: 'visible' });
  await page.waitForFunction(
    ({ tag, index }) => {
      const api = [...document.querySelectorAll(tag)].at(-1)?.panelGrid;
      const focus = api?.getFocusedCell();
      return focus && api.getDisplayedRowAtIndex(focus.rowIndex)?.sourceRowIndex === index;
    },
    { tag, index },
  );
  await cleanup(form);
}

async function testPaginatedItems(page, tag, list) {
  const name = list ? 'sponsors' : 'announcements';
  const property = list ? 'name' : 'text';
  const rows = Array.from({ length: 6 }, (_, index) => ({
    ...data[name][0],
    [property]: `Entry ${index + 1}`,
  }));
  const form = await mount(page, tag, name, {
    options: {
      collapsed: !list,
      collapsible: false,
      collapseNewItems: false,
      pagination: { pageSize: 2, pageSizeOptions: [2, 3] },
    },
    data: { [name]: rows },
    errors: [
      {
        instancePath: `/${name}/4/${property}`,
        keyword: 'review',
        schemaPath: '#/review',
        params: {},
        message: 'Review this item',
      },
    ],
  });
  const pager = form.getByRole('navigation', { name: 'Pagination' });
  const item = (index) => form.locator(`[data-array-item="${index}"]`);
  const editor = form
    .getByRole('textbox', { name: list ? 'Name' : 'Text', exact: true })
    .filter({ visible: true });
  try {
    await item(1).click();
    await editor.fill('Edited second entry');
    await pager.getByRole('button', { name: 'Next page' }).press('Enter');
    await item(2).waitFor();
    await item(1).waitFor({ state: 'hidden' });
    if (list) assert.equal(await editor.inputValue(), 'Edited second entry');

    await pager.getByRole('button', { name: /Page 3.*1 error/ }).click();
    await item(4).waitFor();
    assert.equal(await editor.inputValue(), 'Entry 5');

    const size = pager.getByRole('combobox', { name: 'Items per page' });
    await changeCollectionPageSize(page, size, 3);
    await item(3).waitFor();
    assert.equal(await editor.inputValue(), 'Entry 5');

    await form.getByRole('button', { name: /^Add/ }).click();
    await item(6).getByText('Item 7', { exact: true }).waitFor();
    assert.equal(await editor.inputValue(), '');
    assert.equal(
      await form.evaluate(
        (element, key) => element.panelData[key][1].name ?? element.panelData[key][1].text,
        name,
      ),
      'Edited second entry',
    );
  } finally {
    await cleanup(form);
  }
}

export async function testCollectionRemoval(page, tag) {
  await testPublishedPendingDelete(page, tag);
  await testRemovalWithDraft(page, tag, 'sessions', 'title', 'always');
  await testRemovalWithDraft(page, tag, 'announcements', 'text', 'always');
  await testRemovalWithDraft(page, tag, 'sponsors', 'name', 'never');
}

async function testPublishedPendingDelete(page, tag) {
  const { input, expected } = behavior.find(({ id }) => id === 'pending-delete');
  const [{ queueEdit }, { deleteIndex }] = input.actions;
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { rows: { type: 'array', items: { type: 'string' } } } },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/rows', options: { table: true } },
        { type: 'Button', action: 'readCurrentData', label: 'Read current data' },
      ],
    },
    data: { rows: input.data },
  });
  const entry = form.locator(`[data-array-table-row="${queueEdit.index}"]`).getByRole('textbox');
  const action = await watchReadAction(form);
  try {
    assert.equal(await entry.inputValue(), input.data[queueEdit.index]);
    const beforeDelete = await entry.evaluate(
      (editor, { tag, input, queueEdit, deleteIndex }) => {
        const host = editor.getRootNode().host.closest(tag);
        function deleteWhenPending({ detail }) {
          if (!(Array.isArray(detail) ? detail[0] : detail).pending) return;
          host.removeEventListener('validity-change', deleteWhenPending);
          host.data = { rows: input.data.filter((_, index) => index !== deleteIndex) };
        }
        host.addEventListener('validity-change', deleteWhenPending);
        editor.focus();
        editor.value = queueEdit.value;
        editor.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        return host.latestData.rows;
      },
      { tag, input, queueEdit, deleteIndex },
    );
    assert.deepEqual(beforeDelete, input.data);
    const host = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.latestData?.rows.length === 1, host);
    } finally {
      await host.dispose();
    }
    assert.equal(await entry.inputValue(), expected.data[queueEdit.index]);
    await action.expectData({ rows: expected.data });
    assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  } finally {
    await cleanup(form);
  }
}

async function replaceHostDataAfterEdit(form, collection, property) {
  await form.evaluate(
    (el, { collection, property }) => {
      let replaced = false;
      el.addEventListener('change', () => {
        if (!replaced && el.panelData[collection][1]?.[property] === 'Edit before replacement') {
          const replacement = JSON.parse(JSON.stringify(el.panelData));
          replacement[collection][1][property] = 'Host replacement';
          replaced = true;
          el.data = replacement;
        }
        if (el.panelData[collection].length === 1) el.removalReachedReplacement = true;
      });
    },
    { collection, property },
  );
}

function removalDraftFields(form, tag, collection, property) {
  const table = collection === 'sessions';
  const survivingItem = form.locator(
    table ? '[data-array-table-row="1"]' : '[data-array-item="1"]',
  );
  const itemEditor = form
    .getByRole('textbox', {
      name: property === 'name' ? 'Name' : 'Text',
      exact: true,
      includeHidden: true,
    })
    .filter({ visible: true });
  const editor = table ? survivingItem.locator('input:not([type="checkbox"])').first() : itemEditor;
  const firstRow = form.locator('[data-array-table-row="0"]');
  const remove = table
    ? tableRowDelete(form, firstRow, tag)
    : form.getByRole('button', { name: /^(remove|delete)/i }).first();
  const dialog = form.getByRole('dialog', { name: 'Delete row?' });
  return { table, survivingItem, editor, firstRow, remove, dialog };
}

async function testRemovalWithDraft(page, tag, collection, property, confirmation) {
  const second = data[collection][1];
  const form = await mount(page, tag, collection, {
    options: { collapsed: true, collapsible: false, confirmation: { delete: confirmation } },
  });
  const { table, survivingItem, editor, firstRow, remove, dialog } = removalDraftFields(
    form,
    tag,
    collection,
    property,
  );
  async function queueEditAndRemove(value, action) {
    const handle = await editor.elementHandle();
    try {
      await action.evaluate(
        (button, { input, value }) => {
          input.value = value;
          input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
          button.click();
        },
        { input: handle, value },
      );
    } finally {
      await handle.dispose();
    }
  }
  try {
    if (table) await selectTableRow(firstRow, tag);
    else await survivingItem.click();
    assert.equal(await editor.inputValue(), second[property]);
    if (confirmation === 'always') {
      await remove.click();
      await dialog.waitFor({ timeout: 3000 });
    } else {
      await replaceHostDataAfterEdit(form, collection, property);
      await queueEditAndRemove('Edit before replacement', remove);
      await survivingItem.getByText('Host replacement', { exact: true }).waitFor();
      assert.equal(await form.evaluate((el) => el.removalReachedReplacement), undefined);
      await survivingItem.click();
      if (table) await selectTableRow(firstRow, tag);
    }
    const action =
      confirmation === 'always' ? dialog.getByRole('button', { name: 'Confirm' }) : remove;
    await queueEditAndRemove('Queued edit', action);
    await survivingItem.waitFor({ state: 'detached', timeout: 3000 });
    assert.deepEqual(await form.evaluate((el, key) => el.panelData[key], collection), [
      { ...second, [property]: 'Queued edit' },
    ]);
    if (!table) assert.equal(await editor.inputValue(), 'Queued edit');
  } finally {
    await cleanup(form);
  }
}

async function testArrayItemLabels(page, tag) {
  const tier = {
    type: 'string',
    oneOf: [
      { const: 'eng', title: 'Engineering', i18n: 'tier.eng' },
      { const: 'fin', title: 'Finance', i18n: 'tier.fin' },
    ],
  };
  const form = await mount(page, tag, 'sponsors', {
    options: { elementLabelProp: 'tier', hideAvatar: true },
    schema: { $defs: { tier } },
    properties: {
      sponsors: {
        ...schema.properties.sponsors,
        items: {
          type: 'object',
          properties: { name: { type: 'string' }, tier: { $ref: '#/$defs/tier' } },
        },
      },
    },
    data: {
      sponsors: ['eng', 'eng', 0, false, 'legacy', undefined].map((value, index) => ({
        name: `Record ${index + 1}`,
        tier: value,
      })),
    },
    translations: {
      de: {
        'tier.eng': 'Entwicklung',
        'tier.fin': 'Finanzen',
        'sponsors.tier.legacy': 'Translated invalid value',
        'collection.itemLabel': 'Eintrag {index}',
      },
    },
  });
  const row = (index) => form.locator(`[data-array-item="${index}"]`);
  const label = (index, text) => row(index).getByText(text, { exact: true });
  try {
    await label(0, 'Engineering').waitFor();
    await label(1, 'Engineering').click();
    const editor = form.getByRole('textbox', { name: 'Name', exact: true });
    await editor.evaluate((input) => (input.dataset.localeProbe = 'retained'));
    await form.evaluate((element) => (element.locale = 'de'));
    await label(0, 'Entwicklung').waitFor();
    await label(1, 'Entwicklung').waitFor();
    await label(2, '0').waitFor();
    await label(3, 'false').waitFor();
    await label(4, 'legacy').waitFor();
    await label(5, 'Eintrag 6').waitFor();
    assert.equal(await editor.inputValue(), 'Record 2');
    assert.equal(await editor.getAttribute('data-locale-probe'), 'retained');
    await selectOneOf(page, form.getByRole('combobox', { name: 'Tier', exact: true }), 'Finanzen');
    await label(1, 'Finanzen').waitFor();
    await label(0, 'Entwicklung').waitFor();
    assert.equal(await form.evaluate((element) => element.panelData.sponsors[1].tier), 'fin');
  } finally {
    await cleanup(form);
  }
}

async function testReplacedItems(page, tag, list) {
  const collection = list ? 'sponsors' : 'announcements';
  const property = list ? 'name' : 'text';
  const form = await mount(page, tag, collection, {
    options: { collapsed: true, collapsible: false },
    data: {
      [collection]: ['Before', 'Selected'].map((value) => ({
        ...data[collection][0],
        [property]: value,
      })),
    },
  });
  const editor = form
    .getByRole('textbox', { name: list ? 'Name' : 'Text', exact: true })
    .filter({ visible: true });
  try {
    await form.locator('[data-array-item="1"]').click();
    await editor.fill('Saved selection');
    await editor.press('Tab');
    assert.equal(await editor.inputValue(), 'Saved selection');

    await editor.evaluate((input, key) => {
      const host = input.getRootNode().host;
      input.focus();
      input.value = 'Draft before reorder';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
      const current = host.panelData;
      host.data = { ...current, [key]: current[key].toReversed() };
    }, collection);
    await form.locator('[data-array-item="0"]').getByText('Saved selection').waitFor();
    const retained = editor.and(form.locator('input[value="Saved selection"]'));
    await retained.waitFor();

    await retained.evaluate(
      (input, { collection, property }) => {
        const host = input.getRootNode().host;
        input.focus();
        input.value = 'Draft before replacement';
        input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        const replacement = JSON.parse(JSON.stringify(host.panelData));
        replacement[collection][1][property] = 'Host replacement';
        host.data = replacement;
      },
      { collection, property },
    );
    await editor.first().waitFor({ state: 'hidden' });
    await form.locator('[data-array-item="0"]').click();
    assert.equal(await editor.inputValue(), 'Saved selection');
    assert.deepEqual(
      await form.evaluate(
        (element, { collection, property }) =>
          element.panelData[collection].map((item) => item[property]),
        { collection, property },
      ),
      ['Saved selection', 'Host replacement'],
    );
  } finally {
    await cleanup(form);
  }
}

export async function testArrayPanel(page, tag) {
  await testCollectionToolbars(page, tag);
  await testTable(page, tag);
  await testExpandable(page, tag);
  await testList(page, tag);
  await testListResize(page, tag);
  await testListOverflow(page, tag);
  await testPaginatedItems(page, tag, false);
  await testPaginatedItems(page, tag, true);
  await testArrayItemLabels(page, tag);
  await testReplacedItems(page, tag, false);
  await testReplacedItems(page, tag, true);
  await testCollectionRemoval(page, tag);
  await testCollectionReorderPermissions(page, tag);
  if (tag === 'jsonforms-vue-vuetify') await testGrid(page, tag);
}

export async function testCollectionToolbars(page, tag) {
  for (const name of ['announcements', 'sponsors', 'sessions']) {
    const form = await mount(page, tag, name, {
      data: { [name]: [] },
      translations: {
        en: { [`${name}.noDataMessage`]: 'No entries yet' },
        bg: { [`${name}.noDataMessage`]: 'Няма записи' },
      },
      options: {
        collapsible: false,
        restrict: true,
        antdv: { AddButton: { disabled: false } },
        shadcn: { AddButton: { disabled: false } },
      },
    });
    try {
      const add = form.getByRole('button', { name: /^Add/ }).first();
      await add.waitFor();
      await form.evaluate((el) => (el.readonly = true));
      await add.and(form.locator(':disabled')).waitFor({ timeout: 5000 });
      assert.deepEqual(await form.evaluate((el, key) => el.panelData[key], name), []);
      await form.evaluate((el) => (el.readonly = false));
      await add.and(form.locator(':enabled')).waitFor({ timeout: 5000 });

      if (name !== 'sessions') {
        await form.getByText('No entries yet', { exact: true }).waitFor({ timeout: 5000 });
        await form.evaluate((el) => (el.locale = 'bg'));
        await form.getByText('Няма записи', { exact: true }).waitFor({ timeout: 5000 });
      }
      await form.evaluate((el, key) => {
        const schema = structuredClone(el.schema);
        schema.properties[key].maxItems = 0;
        el.schema = schema;
      }, name);
      await add.and(form.locator(':disabled')).waitFor({ timeout: 5000 });
    } finally {
      await cleanup(form);
    }
  }
  const form = await mount(page, tag, 'sessions', {
    properties: { sessions: { ...schema.properties.sessions, minItems: data.sessions.length } },
    options: {
      collapsible: false,
      restrict: true,
      antdv: { RemoveButton: { disabled: false } },
      shadcn: { RemoveButton: { disabled: false } },
    },
  });
  try {
    const row = form.locator('[data-array-table-row]').first();
    const remove = tableRowDelete(form, row, tag);
    await selectTableRow(row, tag);
    await remove.and(form.locator(':disabled')).waitFor({ timeout: 5000 });
    assert.deepEqual(await form.evaluate((el) => el.panelData.sessions), data.sessions);
    await form.evaluate((el) => {
      const schema = structuredClone(el.schema);
      schema.properties.sessions.minItems = 0;
      el.schema = schema;
    });
    await remove.and(form.locator(':enabled')).waitFor({ timeout: 5000 });
  } finally {
    await cleanup(form);
  }
}

export async function testCollectionReorderPermissions(page, tag) {
  for (const name of ['announcements', 'sponsors']) {
    const form = await mount(page, tag, name, { options: { showSortButtons: true } });
    try {
      if ((await toggle(form).getAttribute('aria-expanded')) === 'false') await press(form, true);
      const move = form.getByRole('button', { name: /move.*down/i }).first();
      assert.equal(await move.isEnabled(), true);
      await form.evaluate((element, key) => {
        const properties = { ...element.schema.properties };
        const array = properties[key];
        properties[key] = { ...array, items: { ...array.items, readOnly: true } };
        element.schema = { ...element.schema, properties };
      }, name);
      await move.and(form.locator(':disabled')).waitFor({ timeout: 3500 });
      await move.evaluate((button) => button.click());
      assert.deepEqual(
        await form.evaluate((element, key) => element.panelData[key], name),
        data[name],
      );
    } finally {
      await cleanup(form);
    }
  }
}
