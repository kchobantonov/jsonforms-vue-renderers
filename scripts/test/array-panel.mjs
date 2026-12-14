import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/schema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/array-controls/data.json' with { type: 'json' };
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/uischema.json' with { type: 'json' };
import { changeCollectionPageSize } from './collection-pager.mjs';
import { selectOneOf } from './oneof-select.mjs';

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
  await toggle(form).first().press('Enter');
  await body(form).waitFor({ state: expanded ? 'visible' : 'hidden' });
  assert.equal(await toggle(form).first().getAttribute('aria-expanded'), String(expanded));
  assert.equal(
    await toggle(form).first().getAttribute('aria-controls'),
    await body(form).getAttribute('id'),
  );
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
  const title = row.locator('input').first();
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
  await testTable(page, tag);
  await testExpandable(page, tag);
  await testList(page, tag);
  await testListResize(page, tag);
  await testPaginatedItems(page, tag, false);
  await testPaginatedItems(page, tag, true);
  await testArrayItemLabels(page, tag);
  await testReplacedItems(page, tag, false);
  await testReplacedItems(page, tag, true);
  if (tag === 'jsonforms-vue-vuetify') await testGrid(page, tag);
}
