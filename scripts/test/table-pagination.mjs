import { isVuetifyTable, selectTableRow, tableRowDelete } from './table-row-removal.mjs';
import {
  assertCollectionPageSize,
  assertCollectionPageSizes,
  changeCollectionPageSize,
} from './collection-pager.mjs';
import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/schema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/data.json' with { type: 'json' };
import fixture from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';

async function mount(page, tag, variant = {}) {
  await page.evaluate(
    ({ tag, schema, data, fixture, variant }) => {
      const element = document.createElement(tag);
      element.schema = variant.schema ?? schema;
      element.data = variant.data ?? data;
      element.config = variant.config ?? {};
      element.uischema = { ...fixture, options: { ...fixture.options, ...variant.options } };
      if (element.uischema.options.variant === 'ag-grid') {
        element.uischema.options.agGridOptions = {
          ...element.uischema.options.agGridOptions,
          onFirstDataRendered: ({ api }) => (element.pagingGrid = api),
        };
      }
      if (variant.readAction) {
        element.uischema = {
          type: 'VerticalLayout',
          elements: [element.uischema, { type: 'Button', label: 'Read grid', action: 'readGrid' }],
        };
        element.gridActionCount = 0;
        element.addEventListener('handle-action', ({ detail }) => {
          element.gridActionCount += 1;
          element.actionData = (Array.isArray(detail) ? detail[0] : detail).context.data;
        });
        element.addEventListener('validity-change', ({ detail }) => {
          element.pendingGridEdit = (Array.isArray(detail) ? detail[0] : detail).pending;
        });
      }
      element.tableChanges = [];
      element.addEventListener('change', ({ detail }) => {
        const [event] = Array.isArray(detail) ? detail : [detail];
        element.tableChanges.push(event.data);
      });
      document.body.append(element);
    },
    { tag, schema, data, fixture, variant },
  );
  return page.locator(tag).last();
}

const pager = (form) => form.getByRole('navigation', { name: 'Pagination' });
const ordinaryRows = (form) => form.locator('[data-array-table-row]');

async function testTableTranslations(page, tag) {
  const form = await mount(page, tag, {
    data: { applicants: [] },
    options: { showSortButtons: true },
  });
  const add = form.getByRole('button', { name: 'Добави кандидат', exact: true });
  const translatedEmpty = form.getByText('Няма кандидати', { exact: true });
  const defaultAdd = form.getByRole('button', { name: /^Add to .* button$/ });
  try {
    await defaultAdd.waitFor();
    await form.evaluate((element) => {
      element.translations = {
        bg: {
          'applicants.addAriaLabel': 'Добави кандидат',
          'applicants.addTooltip': 'Нов кандидат',
          'applicants.noDataMessage': 'Няма кандидати',
          'applicants.removeAriaLabel': 'Изтрий кандидат',
          'collection.deleteSelected': 'Изтрий избраните кандидати',
          'applicants.upAriaLabel': 'Премести кандидата нагоре',
        },
      };
      element.locale = 'bg';
    });
    await translatedEmpty.waitFor();
    await add.waitFor();
    assert.equal(await defaultAdd.count(), 0);
    assert.deepEqual(await form.evaluate((element) => element.tableChanges.at(-1)), {
      applicants: [],
    });

    await add.press('Enter');
    const row = ordinaryRows(form).first();
    const deleteLabel = isVuetifyTable(tag) ? 'Изтрий избраните кандидати' : 'Изтрий кандидат';
    const deleteScope = isVuetifyTable(tag) ? form : row;
    await deleteScope.getByRole('button', { name: deleteLabel, exact: true }).waitFor();
    assert.ok(
      await row
        .getByRole('button', { name: 'Премести кандидата нагоре', exact: true })
        .isDisabled(),
    );
    await translatedEmpty.waitFor({ state: 'hidden' });
    await form.evaluate((element) => (element.locale = 'en'));
    await defaultAdd.waitFor();
    await tableRowDelete(form, row, tag).waitFor();
    assert.equal(await ordinaryRows(form).count(), 1);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

async function waitForDefaultTablePage(form) {
  await pager(form).getByText('Page 1 of 3', { exact: true }).waitFor();
  const rows = ordinaryRows(form);
  assert.equal(await rows.count(), 5);
  return rows;
}

export async function testOrdinaryPagination(page, tag) {
  const form = await mount(page, tag, {
    config: { pagination: false, jsonformsExtended: { array: { pagination: false } } },
    options: { confirmation: { delete: 'never' } },
  });
  const rows = await waitForDefaultTablePage(form);
  if (tag.endsWith('vuetify')) {
    const native = pager(form).locator('.v-pagination');
    await native.getByRole('button', { name: 'Page 2 of 3', exact: true }).press('Enter');
    await pager(form).getByText('Page 2 of 3', { exact: true }).waitFor();
    assert.equal(await rows.first().getAttribute('data-array-table-row'), '5');
  }
  if (tag.endsWith('antdv')) {
    await pager(form).locator('.ant-pagination').waitFor();
  }
  if (tag.endsWith('shadcn')) {
    const second = pager(form).getByRole('button', { name: 'Page 2 of 3', exact: true });
    await second.press('Enter');
    await second.and(pager(form).locator('[aria-current="page"]')).waitFor();
    assert.equal(await rows.first().getAttribute('data-array-table-row'), '5');
  }
  await form.evaluate((el) => {
    el.additionalErrors = [
      {
        instancePath: '/applicants/10/name',
        schemaPath: '#/properties/applicants/items/properties/name',
        keyword: 'host',
        params: {},
        message: 'Inspect this name',
      },
    ];
  });
  await pager(form).getByRole('button', { name: 'Page 3: 1 error' }).press('Enter');
  await pager(form).getByText('Page 3 of 3', { exact: true }).waitFor();
  assert.equal(await rows.count(), 2);
  assert.equal(
    await form.evaluate((el) => el.shadowRoot.activeElement?.getAttribute('data-array-table-row')),
    '10',
  );

  const size = pager(form).getByRole('combobox', { name: 'Items per page' });
  await changeCollectionPageSize(page, size, 10);
  await pager(form).getByText('Page 2 of 2', { exact: true }).waitFor();
  assert.equal(await rows.first().getAttribute('data-array-table-row'), '10');
  assert.equal(await rows.count(), 2);
  const name = rows.first().getByRole('textbox', { name: 'Name', exact: true });
  assert.equal(await name.inputValue(), 'Applicant 11');
  await name.fill('Edited applicant');
  await name.press('Tab');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1).tableChanges.at(-1)?.applicants[10]?.name ===
      'Edited applicant',
    tag,
  );
  const edited = await form.evaluate((el) => el.tableChanges.at(-1).applicants);
  assert.equal(edited.length, data.applicants.length);
  assert.equal(edited[0].name, data.applicants[0].name);

  await changeCollectionPageSize(page, size, 5);
  await pager(form).getByText('Page 3 of 3', { exact: true }).waitFor();
  await pager(form).getByRole('button', { name: 'Previous page' }).click();
  await pager(form).getByText('Page 2 of 3', { exact: true }).waitFor();
  await form.getByRole('button', { name: /^Add/ }).click();
  await pager(form).getByText('Page 3 of 3', { exact: true }).waitFor();
  await form.locator('[data-array-table-row="12"]').waitFor();
  assert.equal(await rows.count(), 3);
  await selectTableRow(rows.last(), tag);
  await tableRowDelete(form, rows.last(), tag).click();
  await form.locator('[data-array-table-row="12"]').waitFor({ state: 'detached' });
  assert.equal(await rows.count(), 2);

  await form.evaluate((el) => {
    const latest = el.tableChanges.at(-1);
    el.data = { applicants: latest.applicants.slice(0, 4) };
  });
  await pager(form).waitFor({ state: 'hidden' });
  assert.equal(await rows.count(), 4);
  await form.evaluate((el) => el.remove());
}

async function testPageDefaults(page, tag) {
  const form = await mount(page, tag, {
    options: { pagination: undefined },
    config: { pagination: false },
  });
  const rows = await waitForDefaultTablePage(form);
  await form.evaluate((el) => {
    el.config = {
      jsonformsExtended: { array: { pagination: { pageSize: 2, pageSizeOptions: [4, 8] } } },
    };
  });
  await pager(form).getByText('Page 1 of 6', { exact: true }).waitFor();
  const size = pager(form).getByRole('combobox', { name: 'Items per page' });
  await assertCollectionPageSize(size, 2);
  await assertCollectionPageSizes(page, size, [2, 4, 8]);
  await changeCollectionPageSize(page, size, 4);
  await pager(form).getByText('Page 1 of 3', { exact: true }).waitFor();
  await assertCollectionPageSizes(page, size, [2, 4, 8]);
  await changeCollectionPageSize(page, size, 2);
  await pager(form).getByText('Page 1 of 6', { exact: true }).waitFor();
  if (tag.endsWith('vuetify')) {
    await form.evaluate((el) => {
      el.translations = { bg: { 'collection.page': 'Страница ${current} от ${pages}' } };
      el.locale = 'bg';
    });
    const second = pager(form).getByRole('button', { name: 'Страница 2 от 6', exact: true });
    await second.press('Enter');
    await second.and(pager(form).locator('[aria-current="true"]')).waitFor();
    await pager(form).getByText('Страница 2 от 6', { exact: true }).waitFor();
  }
  await form.evaluate((el) => {
    el.uischema = { ...el.uischema, options: { ...el.uischema.options, pagination: false } };
  });
  await pager(form).waitFor({ state: 'hidden' });
  assert.equal(await rows.count(), 12);
  await form.evaluate((el) => el.remove());
}

export async function testGridTheme(page, tag) {
  if (!tag.endsWith('vuetify')) {
    await testGridColorAndDirection(page, tag);
    return;
  }
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    uischema: { ...fixture, options: { ...fixture.options, variant: 'ag-grid' } },
    mode: 'light',
    vuetifyOptions: {
      theme: {
        defaultTheme: 'probeLight',
        themes: {
          probeLight: { dark: false, colors: { surface: '#123a56' } },
          probeDark: { dark: true, colors: { surface: '#264664' } },
          gridLight: { dark: false, colors: { surface: '#325278' } },
          gridDark: { dark: true, colors: { surface: '#140f35' } },
        },
      },
    },
  });
  const grid = form.locator('.v-ag-grid');
  const row = grid.locator('[role="row"][row-index="0"]');
  async function expectTheme(theme, color) {
    await grid.and(form.locator(`.v-theme--${theme}`)).waitFor({ timeout: 5000 });
    assert.equal(
      await grid.locator('.ag-root-wrapper').evaluate((el) => getComputedStyle(el).backgroundColor),
      color,
    );
  }
  try {
    await expectTheme('probeLight', 'rgb(18, 58, 86)');
    await row.waitFor();
    const text = await row.textContent();
    await form.evaluate((el) => (el.mode = 'dark'));
    await expectTheme('probeDark', 'rgb(38, 70, 100)');
    await form.evaluate((el) => {
      const options = { ...el.uischema.options, vuetify: { 'v-ag-grid': { theme: 'gridLight' } } };
      el.uischema = { ...el.uischema, options };
    });
    await expectTheme('gridDark', 'rgb(20, 15, 53)');
    await form.evaluate((el) => (el.mode = 'light'));
    await expectTheme('gridLight', 'rgb(50, 82, 120)');
    assert.equal(await row.textContent(), text);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testGridColorAndDirection(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema,
    data,
    uischema: { ...fixture, options: { ...fixture.options, variant: 'ag-grid' } },
    mode: 'light',
    rtl: true,
  });
  const surface = form.locator('.ag-root-wrapper');
  try {
    await surface.waitFor();
    await form.locator('.ag-rtl').first().waitFor();
    const initial = await surface.evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.ok(initial !== 'rgba(0, 0, 0, 0)');
    const handle = await surface.elementHandle();
    try {
      await form.evaluate((el) => (el.mode = 'dark'));
      await page.waitForFunction(
        ({ el, initial }) => el.isConnected && getComputedStyle(el).backgroundColor !== initial,
        { el: handle, initial },
        { timeout: 5000 },
      );
    } finally {
      await handle.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testDemoGrid(page, url, tag, webcomponent) {
  await page.goto(`${url}#/examples/spec-ag-grid?drawer=false&use-webcomponent=${webcomponent}`);
  if (tag.endsWith('-vuetify')) {
    const nav = pager(page);
    const size = nav.getByRole('combobox', { name: 'Items per page', exact: true });
    await size.waitFor();
    await nav.locator('.v-pagination').getByRole('button', { name: 'Page 3 of 4' }).waitFor();
    assert.ok((await nav.locator('.v-select').boundingBox()).width <= 112);
    const edit = page.getByRole('button', { name: 'Edit details for row 1', exact: true });
    await edit.locator('.mdi-pencil').waitFor();
    assert.equal((await edit.innerText()).trim(), '');
    const actions = edit.locator('xpath=ancestor::td[1]');
    assert.equal(await actions.getByRole('button').count(), 1);
    const [editBox, cellBox] = await Promise.all([edit.boundingBox(), actions.boundingBox()]);
    assert.ok(Math.abs(editBox.y + editBox.height / 2 - cellBox.y - cellBox.height / 2) <= 1);
  }
  await page.getByRole('tab', { name: 'AG Grid: portable', exact: true }).click();
  const grid = page.getByRole('grid').filter({ visible: true });
  await grid.getByRole('columnheader', { name: 'Name', exact: true }).waitFor();
  const detailFrame = grid.locator(
    'xpath=ancestor::*[contains(@class, "jsonforms-detail-frame")][1]',
  );
  const nav = pager(detailFrame);
  await nav.getByText(/^Page 1 of /).waitFor();
  const edit = grid.getByRole('button', { name: 'Edit details for row 1', exact: true });
  if (tag.endsWith('-vuetify')) await edit.locator('.mdi-pencil').waitFor();
  await edit.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Row 1 details', exact: true });
  assert.equal(
    await dialog.getByRole('textbox', { name: 'Name', exact: true }).inputValue(),
    'Alex Rivera',
  );
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await edit.and(page.locator(':focus')).waitFor();
  await nav.getByRole('button', { name: 'Next page', exact: true }).click();
  await nav.getByText(/^Page 2 of /).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
  if (tag.endsWith('-vuetify')) await verifyVuetifyGridPanelActions(page);
}

async function verifyVuetifyGridPanelActions(page) {
  for (const tab of ['Side panel', 'Bottom panel']) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    // The preceding panel can still be visible during Vuetify's tab transition.
    const grid = page.getByRole('grid').filter({ visible: true }).last();
    const edit = grid.getByRole('button', { name: 'Edit details for row 1', exact: true });
    const hide = page.getByRole('button', { name: 'Hide details', exact: true }).last();
    const show = page.getByRole('button', { name: 'Show details', exact: true }).last();
    if (tab === 'Side panel') {
      await hide.locator('.mdi-eye-off').waitFor({ timeout: 5000 });
      await hide.press('Enter');
    }
    await show.locator('.mdi-eye').waitFor({ timeout: 5000 });
    await edit.locator('.mdi-pencil').waitFor({ timeout: 5000 });
    await edit.press('Enter');
    await hide.locator('.mdi-eye-off').waitFor({ timeout: 5000 });
    await page.getByRole('complementary', { name: 'Row 1 details', exact: true }).last().waitFor();
    await grid.locator('.ag-row[aria-current="true"]').first().waitFor();
    if (tab === 'Side panel') {
      const contact = grid.getByRole('button', { name: 'Remove Contact', exact: true }).first();
      await contact.press('Enter');
      const confirmation = page
        .getByRole('dialog', { name: 'Delete this value?', exact: true })
        .and(page.locator('.v-dialog'));
      const cancel = confirmation.getByRole('button', { name: 'Cancel', exact: true });
      await cancel.and(page.locator(':focus')).waitFor();
      await cancel.press('Escape');
      await confirmation.waitFor({ state: 'hidden' });
      await contact.and(page.locator(':focus')).waitFor();
    }
  }
}

export async function testDemoGridTheme(page, url, tag, webcomponent) {
  await page.addInitScript(() => localStorage.setItem('vuetify-example-theme', 'shrine'));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(`${url}#/examples/ag-grid?drawer=false&use-webcomponent=${webcomponent}`);
  await page.getByRole('tab', { name: 'AG Grid Themes', exact: true }).click();
  const grid = (label) =>
    page
      .getByText(`Comments (${label} theme)`, { exact: true })
      .locator(
        'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " v-card ")][1]',
      )
      .locator('.v-ag-grid');
  await grid('current').and(page.locator('.v-theme--shrine')).waitFor();
  await page.emulateMedia({ colorScheme: 'dark' });
  await grid('current').and(page.locator('.v-theme--shrineDark.ag-theme-quartz-dark')).waitFor();
  await grid('light').and(page.locator('.v-theme--light.ag-theme-quartz')).waitFor();
  await grid('basil').and(page.locator('.v-theme--basil.ag-theme-quartz')).waitFor();
  assert.equal(await page.locator(tag).count(), webcomponent ? 1 : 0);
}

export async function testGridPagination(page, tag) {
  const form = await mount(page, tag, {
    options: {
      variant: 'ag-grid',
      pagination: { pageSize: 6, pageSizeOptions: [6, 12] },
      agGridOptions: { paginationPageSize: 2, paginationPageSizeSelector: [4, 12] },
    },
  });
  await pager(form).getByText('Page 1 of 6', { exact: true }).waitFor();
  await form.locator('.ag-paging-panel').waitFor({ state: 'hidden' });
  const size = pager(form).getByRole('combobox', { name: 'Items per page' });
  await assertCollectionPageSizes(page, size, [2, 4, 12]);
  await pager(form).getByRole('button', { name: 'Next page' }).click();
  await pager(form).getByText('Page 2 of 6', { exact: true }).waitFor();
  await form.evaluate((el) => el.pagingGrid.getDisplayedRowAtIndex(2).setSelected(true));
  await changeCollectionPageSize(page, size, 4);
  await pager(form).getByText('Page 1 of 3', { exact: true }).waitFor();
  await assertCollectionPageSizes(page, size, [2, 4, 12]);
  assert.deepEqual(
    await form.evaluate((el) =>
      el.pagingGrid.getSelectedNodes().map((node) => node.sourceRowIndex),
    ),
    [2],
  );
  await form.evaluate((el) => {
    el.additionalErrors = [
      {
        instancePath: '/applicants/11/name',
        schemaPath: '#/properties/applicants/items/properties/name',
        keyword: 'host',
        params: {},
        message: 'Inspect this name',
      },
    ];
  });
  await pager(form).getByRole('button', { name: 'Page 3: 1 error' }).click();
  await pager(form).getByText('Page 3 of 3', { exact: true }).waitFor();
  assert.equal(await form.evaluate((el) => el.pagingGrid.getFocusedCell()?.rowIndex), 11);
  await pager(form).getByRole('button', { name: 'Previous page' }).click();
  await pager(form).getByText('Page 2 of 3', { exact: true }).waitFor();
  await form.evaluate((el) => el.pagingGrid.setGridOption('quickFilterText', 'Applicant 0'));
  const filteredError = pager(form).getByRole('button', { name: 'Go to first filtered error' });
  await filteredError.press('Enter');
  await pager(form).getByText('Page 3 of 3', { exact: true }).waitFor();
  assert.equal(await form.evaluate((el) => el.pagingGrid.getFocusedCell()?.rowIndex), 11);
  assert.equal(await form.evaluate((el) => el.pagingGrid.isQuickFilterPresent()), false);
  await form.evaluate((el) => el.pagingGrid.setGridOption('quickFilterText', 'Applicant 0'));
  await assertGridRevealFilteredAddition(form, 12, 'isQuickFilterPresent');
  await form.evaluate(async (el) => {
    const api = el.pagingGrid;
    await api.setColumnFilterModel('name', {
      filterType: 'text',
      type: 'equals',
      filter: 'Applicant 01',
    });
    api.onFilterChanged();
  });
  assert.equal(await form.evaluate((el) => el.pagingGrid.getDisplayedRowCount()), 1);
  await assertGridRevealFilteredAddition(form, 13, 'isColumnFilterPresent');

  await form.evaluate((el) => {
    el.uischema = {
      ...el.uischema,
      options: {
        ...el.uischema.options,
        agGridOptions: { ...el.uischema.options.agGridOptions, paginationPageSizeSelector: false },
      },
    };
  });
  await size.waitFor({ state: 'hidden' });
  assert.equal(await pager(form).getByRole('button', { name: 'Previous page' }).isVisible(), true);

  await form.evaluate((el) => {
    el.uischema = {
      ...el.uischema,
      options: {
        ...el.uischema.options,
        agGridOptions: { pagination: false },
      },
    };
  });
  await pager(form).waitFor({ state: 'hidden' });
  assert.equal(await form.evaluate((el) => el.pagingGrid.getGridOption('pagination')), false);
  assert.equal(await form.evaluate((el) => el.pagingGrid.paginationGetRowCount()), 14);
  await form.evaluate((el) => el.remove());
}

async function assertGridRevealFilteredAddition(form, sourceIndex, filterMethod) {
  await form.getByRole('button', { name: /^Add/ }).click();
  const notice = form.getByRole('status').filter({ hasText: 'The new item is hidden' });
  await notice.waitFor();
  assert.equal(
    await form.evaluate((el) => el.tableChanges.at(-1).applicants.length),
    sourceIndex + 1,
  );
  assert.equal(await form.evaluate((el, method) => el.pagingGrid[method](), filterMethod), true);
  await notice.getByRole('button', { name: 'Clear filters' }).press('Enter');
  await notice.waitFor({ state: 'hidden' });
  await pager(form).getByText('Page 4 of 4', { exact: true }).waitFor();
  await form.locator(`.ag-row[row-index="${sourceIndex}"] .ag-cell-focus`).waitFor();
  assert.equal(await form.evaluate((el, method) => el.pagingGrid[method](), filterMethod), false);
}

export async function testTableErrorAfterEdit(page, tag) {
  const form = await mount(page, tag, { data: { applicants: data.applicants.slice(0, 2) } });
  try {
    await form.evaluate((el) => {
      el.additionalErrors = [
        {
          instancePath: '/applicants/0/email',
          schemaPath: '#/properties/applicants/items/properties/email',
          keyword: 'host',
          params: {},
          message: 'Inspect this email',
        },
      ];
    });
    const row = ordinaryRows(form).first();
    const name = row.getByRole('textbox').first();
    const reveal = form.getByRole('button', { name: 'Go to first error', exact: true });
    const button = await reveal.elementHandle();
    const host = await form.elementHandle();
    try {
      await name.evaluate((input, button) => {
        input.focus();
        input.value = 'Updated applicant';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        button.click();
      }, button);
      await page.waitForFunction(
        (el) => el.shadowRoot.activeElement?.getAttribute('data-array-table-row') === '0',
        host,
        { timeout: 3000 },
      );
      assert.equal(
        await form.evaluate((el) => el.tableChanges.at(-1).applicants[0].name),
        'Updated applicant',
      );
    } finally {
      await button.dispose();
      await host.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testGridErrorAfterEdit(page, tag) {
  const referenced = structuredClone(schema);
  const fields = referenced.properties.applicants.items.properties;
  referenced.definitions = { ...referenced.definitions, email: fields.email };
  fields.email = { $ref: '#/definitions/email', readOnly: true };
  const form = await mount(page, tag, {
    schema: referenced,
    data: { applicants: data.applicants.slice(0, 2) },
    options: {
      variant: 'ag-grid',
      agGridOptions: {
        columnDefs: [
          { field: 'name', editable: true },
          { field: 'email', editable: true },
        ],
      },
    },
  });
  try {
    await form.locator('.ag-center-cols-container .ag-row').nth(1).waitFor();
    assert.equal(
      await form.evaluate((el) =>
        el.pagingGrid.getColumn('email').isCellEditable(el.pagingGrid.getDisplayedRowAtIndex(0)),
      ),
      false,
    );
    await form.evaluate((el) => {
      el.additionalErrors = [
        {
          instancePath: '/applicants/0/email',
          schemaPath: '#/properties/applicants/items/properties/email',
          keyword: 'host',
          params: {},
          message: 'Inspect this email',
        },
      ];
      el.pagingGrid.startEditingCell({ rowIndex: 0, colKey: 'name' });
    });
    await form.locator('.ag-cell-inline-editing input').fill('Updated applicant');
    const reveal = form.getByRole('button', { name: 'Go to first error', exact: true });
    await reveal.evaluate((button) => button.click());
    const host = await form.elementHandle();
    try {
      await page.waitForFunction(
        (el) => el.tableChanges.at(-1)?.applicants[0].name === 'Updated applicant',
        host,
        { timeout: 3000 },
      );
      await page.waitForFunction(
        (el) => {
          const api = el.pagingGrid;
          const focus = api.getFocusedCell();
          return focus?.rowIndex === 0 && focus.column.getColDef().field === 'email';
        },
        host,
        { timeout: 3000 },
      );
      assert.equal(
        await form.evaluate((el) => el.shadowRoot.activeElement?.getAttribute('col-id')),
        'email',
      );
      await form.evaluate((el) => el.pagingGrid.setColumnsVisible(['email'], false));
      await reveal.press('Enter');
      await page.waitForFunction(
        (el) => {
          const api = el.pagingGrid;
          const first = api.getAllDisplayedColumns()[0];
          return el.shadowRoot.activeElement?.getAttribute('col-id') === first.getColId();
        },
        host,
        { timeout: 3000 },
      );
    } finally {
      await host.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
  await testClearedGridErrorAfterEdit(page, tag);
}

async function testClearedGridErrorAfterEdit(page, tag) {
  const form = await mount(page, tag, {
    options: {
      variant: 'ag-grid',
      agGridOptions: { columnDefs: [{ field: 'name', editable: true }, { field: 'email' }] },
    },
  });
  try {
    await form.locator('.ag-center-cols-container .ag-row').first().waitFor();
    await form.evaluate((el) => {
      el.pagingGrid.setGridOption('quickFilterText', 'Applicant 01');
      el.additionalErrors = [
        {
          instancePath: '/applicants/11/email',
          schemaPath: '',
          keyword: 'host',
          params: {},
          message: 'Review the filtered applicant',
        },
      ];
      el.addEventListener('change', ({ detail }) => {
        const event = Array.isArray(detail) ? detail[0] : detail;
        if (
          el.additionalErrors.length &&
          event.data.applicants[0].name === 'Applicant 01 revised'
        ) {
          el.additionalErrors = [];
        }
      });
      el.pagingGrid.startEditingCell({ rowIndex: 0, colKey: 'name' });
    });
    await form.locator('.ag-cell-inline-editing input').fill('Applicant 01 revised');
    const error = pager(form).getByRole('button', { name: 'Go to first filtered error' });
    await error.evaluate((button) => button.click());
    await error.waitFor({ state: 'hidden', timeout: 6000 });
    assert.deepEqual(
      await form.evaluate((el) => ({
        name: el.tableChanges.at(-1).applicants[0].name,
        filter: el.pagingGrid.getGridOption('quickFilterText'),
        visible: el.pagingGrid.getDisplayedRowCount(),
      })),
      { name: 'Applicant 01 revised', filter: 'Applicant 01', visible: 1 },
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testGridAutoPageSize(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  const form = await mount(page, tag, {
    options: {
      variant: 'ag-grid',
      gridHeight: '190px',
      pagination: { pageSize: 6, pageSizeOptions: [6, 12] },
      agGridOptions: { paginationAutoPageSize: true, headerHeight: 35, rowHeight: 35 },
    },
  });
  try {
    await form.locator('.ag-center-cols-container .ag-row').first().waitFor();
    const host = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.pagingGrid?.paginationGetPageSize() === 4, host);
      await pager(form).getByText('Page 1 of 3', { exact: true }).waitFor({ timeout: 3000 });
      assert.equal(await pager(form).getByRole('combobox', { name: 'Items per page' }).count(), 0);
      await pager(form).getByRole('button', { name: 'Page 3 of 3', exact: true }).click();
      await pager(form).getByText('Page 3 of 3', { exact: true }).waitFor();

      await host.evaluate((el) => {
        el.uischema = {
          ...el.uischema,
          options: { ...el.uischema.options, gridHeight: '120px' },
        };
        el.additionalErrors = [
          {
            instancePath: '/applicants/3/email',
            schemaPath: '#/properties/applicants/items/properties/email',
            keyword: 'host',
            params: {},
            message: 'Check this email',
          },
        ];
      });
      await page.waitForFunction((el) => el.pagingGrid.paginationGetPageSize() === 2, host);
      await pager(form).getByText('Page 5 of 6', { exact: true }).waitFor();
      await pager(form).getByRole('button', { name: 'Page 2: 1 error' }).click();
      await pager(form).getByText('Page 2 of 6', { exact: true }).waitFor();
      assert.equal(await host.evaluate((el) => el.pagingGrid.getFocusedCell()?.rowIndex), 3);
    } finally {
      await host.dispose();
    }
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testPendingTableEdit(page, tag, grid) {
  const form = await mount(page, tag, {
    options: {
      pagination: { pageSize: 1, pageSizeOptions: [1, 2] },
      ...(grid ? { variant: 'ag-grid' } : {}),
      cells: { score: { placeholder: 'Applicant score' } },
    },
    schema: {
      type: 'object',
      properties: {
        applicants: {
          type: 'array',
          items: {
            type: 'object',
            properties: { score: { type: 'integer', maximum: 10 } },
          },
        },
      },
    },
    data: { applicants: [{ score: 1 }, { score: 2 }] },
  });
  await pager(form).getByText('Page 1 of 2', { exact: true }).waitFor();
  const field = form.getByPlaceholder('Applicant score');
  await field.waitFor();
  await field.fill('11');
  await field.press('Tab');
  assert.equal(await field.getAttribute('aria-invalid'), 'true');
  await pager(form).getByRole('button', { name: 'Next page' }).click();
  await pager(form).getByText('Page 1 of 2', { exact: true }).waitFor();
  assert.equal(await field.inputValue(), '11');
  const size = pager(form).getByRole('combobox', { name: 'Items per page' });
  await changeCollectionPageSize(page, size, 2);
  await pager(form).getByText('Page 1 of 2', { exact: true }).waitFor();
  await assertCollectionPageSize(size, 1);
  assert.equal(await field.inputValue(), '11');
  await form.getByRole('button', { name: /^Add/ }).click();
  assert.equal(await field.inputValue(), '11');
  assert.equal(await form.evaluate((el) => el.tableChanges.at(-1).applicants.length), 2);
  await field.fill('3');
  await field.press('Tab');
  await pager(form).getByRole('button', { name: 'Next page' }).click();
  await pager(form).getByText('Page 2 of 2', { exact: true }).waitFor();
  const stored = await form.evaluate((el) => el.tableChanges.at(-1));
  assert.deepEqual(stored, { applicants: [{ score: 3 }, { score: 2 }] });
  await form.evaluate((el) => el.remove());
}

export async function testGridMutationPermissions(page, tag) {
  const applicants = [
    { ...data.applicants[2], name: 'Other applicant' },
    ...data.applicants.slice(0, 2),
  ];
  const initial = { applicants };
  const form = await mount(page, tag, {
    data: initial,
    config: { separateReadonlyFromDisabled: true },
    options: { variant: 'ag-grid', showSortButtons: true },
  });
  const add = form.getByRole('button', { name: /^Add/ });
  const drag = form.locator('.ag-row-drag').first();
  const move = (view = 'unchanged') =>
    form.evaluate((el, view) => {
      const api = el.pagingGrid;
      if (view === 'filtered') api.setGridOption('quickFilterText', 'Applicant 0');
      if (view === 'sorted') api.applyColumnState({ state: [{ colId: 'name', sort: 'asc' }] });
      api.dispatchEvent({
        type: 'rowDragEnd',
        api,
        node: api.getDisplayedRowAtIndex(0),
        overNode: api.getDisplayedRowAtIndex(1),
      });
    }, view);
  try {
    await drag.waitFor();
    assert.equal(await add.isEnabled(), true);
    await form.evaluate((el) => {
      el.readonly = true;
    });
    assert.equal(await add.isDisabled(), true);
    await drag.waitFor({ state: 'hidden' });
    await move();
    assert.deepEqual(await form.evaluate((el) => el.tableChanges.at(-1)), initial);

    await form.evaluate((el) => {
      el.readonly = false;
      el.uischema = { ...el.uischema, options: { ...el.uischema.options, disableAdd: true } };
    });
    await drag.waitFor();
    assert.equal(await add.isDisabled(), true);
    await move('filtered');
    await drag.waitFor({ state: 'hidden' });
    assert.equal(await form.evaluate((el) => el.pagingGrid.getDisplayedRowCount()), 2);
    assert.deepEqual(await form.evaluate((el) => el.tableChanges.at(-1)), initial);
    await form.evaluate((el) => el.pagingGrid.setGridOption('quickFilterText', ''));
    await drag.waitFor();
    await move('sorted');
    await drag.waitFor({ state: 'hidden' });
    assert.deepEqual(await form.evaluate((el) => el.tableChanges.at(-1)), initial);
    await form.evaluate((el) => {
      el.pagingGrid.applyColumnState({ defaultState: { sort: null } });
    });
    await drag.waitFor();
    await move();
    const host = await form.elementHandle();
    try {
      await page.waitForFunction(
        ({ el, first }) => el.tableChanges.at(-1)?.applicants[0]?.name === first,
        { el: host, first: initial.applicants[1].name },
      );
    } finally {
      await host.dispose();
    }
    assert.deepEqual(await form.evaluate((el) => el.tableChanges.at(-1)), {
      applicants: [applicants[1], applicants[0], applicants[2]],
    });
    await form.evaluate((el) => {
      el.uischema = { ...el.uischema, options: { ...el.uischema.options, disableAdd: false } };
    });
    assert.equal(await add.isEnabled(), true);
    await add.click();
    await form.locator('.ag-center-cols-container .ag-row').nth(3).waitFor();
    assert.equal(await form.evaluate((el) => el.tableChanges.at(-1).applicants.length), 4);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testTableAddAfterFlush(page, tag, grid = false) {
  const initial = { applicants: data.applicants.slice(0, 1) };
  const form = await mount(page, tag, {
    data: initial,
    schema: {
      ...schema,
      properties: {
        ...schema.properties,
        applicants: { ...schema.properties.applicants, maxItems: 2 },
      },
    },
    options: { restrict: true, ...(grid && { variant: 'ag-grid' }) },
  });
  const add = form.getByRole('button', { name: /^Add/ });
  try {
    await add.waitFor();
    const changeCount = await form.evaluate((el) => el.tableChanges.length);
    await add.evaluate((button, tag) => {
      button.click();
      button.getRootNode().host.closest(tag).readonly = true;
    }, tag);
    assert.equal(await add.isDisabled(), true);
    assert.equal(await form.evaluate((el) => el.tableChanges.length), changeCount);

    await form.evaluate((el) => (el.readonly = false));
    assert.equal(await add.isEnabled(), true);
    await add.evaluate((button) => {
      button.click();
      button.click();
    });
    assert.equal(await add.isDisabled(), true);
    assert.equal(await form.evaluate((el) => el.tableChanges.at(-1).applicants.length), 2);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

async function testNativeGridEditing(page, tag) {
  const initial = { applicants: data.applicants.slice(0, 2) };
  const form = await mount(page, tag, {
    readAction: true,
    data: initial,
    config: { separateReadonlyFromDisabled: true },
    options: {
      variant: 'ag-grid',
      agGridOptions: { columnDefs: [{ field: 'name', editable: true }] },
    },
  });
  const editor = form.locator('.ag-cell-inline-editing input');
  const start = () =>
    form.evaluate((el) => {
      el.pagingGrid.startEditingCell({ rowIndex: 0, colKey: 'name' });
    });
  try {
    await form.locator('.ag-center-cols-container .ag-row').nth(1).waitFor();
    await start();
    await editor.fill('Native edit');
    const read = form.getByRole('button', { name: 'Read grid', exact: true });
    await read.evaluate((button) => button.click());
    const host = await form.elementHandle();
    try {
      await page.waitForFunction((el) => el.actionData !== undefined, host, { timeout: 3000 });
      assert.equal(await host.evaluate((el) => el.actionData.applicants[0].name), 'Native edit');
      assert.equal(await host.evaluate((el) => el.pendingGridEdit), false);
    } finally {
      await host.dispose();
    }
    assert.deepEqual(await form.evaluate((el) => el.data), initial);

    await start();
    await editor.fill('Stale edit');
    await form.evaluate((el) => {
      el.readonly = true;
    });
    await editor.waitFor({ state: 'hidden' });
    await start();
    assert.equal(await editor.count(), 0);
    await form.evaluate((el) =>
      el.pagingGrid.getDisplayedRowAtIndex(0).setDataValue('name', 'Blocked'),
    );
    assert.deepEqual(await form.evaluate((el) => el.tableChanges.at(-1)), {
      applicants: [{ ...initial.applicants[0], name: 'Native edit' }, initial.applicants[1]],
    });

    await form.evaluate((el) => {
      el.readonly = false;
      const [grid, action] = el.uischema.elements;
      const { options } = grid;
      const nextGrid = {
        ...grid,
        options: {
          ...options,
          agGridOptions: {
            ...options.agGridOptions,
            columnDefs: [
              {
                field: 'name',
                editable: true,
                cellEditorParams: {
                  getValidationErrors: ({ value }) =>
                    value === 'Invalid' ? ['Enter a name'] : null,
                },
                valueSetter({ data, newValue }) {
                  data.name = newValue.toUpperCase();
                  return true;
                },
              },
            ],
          },
        },
      };
      el.uischema = { ...el.uischema, elements: [nextGrid, action] };
    });
    const current = await form.elementHandle();
    try {
      await page.waitForFunction(
        (el) => typeof el.pagingGrid.getColumn('name')?.getColDef().valueSetter === 'function',
        current,
        { timeout: 3000 },
      );
      await start();
      await editor.fill('Invalid');
      await read.evaluate((button) => button.click());
      await page.waitForFunction(
        (el) =>
          el.shadowRoot
            .querySelector('.ag-cell-inline-editing input')
            ?.getAttribute('aria-invalid') === 'true',
        current,
        { timeout: 3000 },
      );
      assert.equal(await current.evaluate((el) => el.gridActionCount), 1);
      assert.equal(await current.evaluate((el) => el.pendingGridEdit), true);

      await editor.fill('Custom setter');
      await read.evaluate((button) => button.click());
      await page.waitForFunction(
        (el) => el.gridActionCount === 2 && el.actionData.applicants[0].name === 'CUSTOM SETTER',
        current,
        { timeout: 3000 },
      );
      assert.equal(await current.evaluate((el) => el.pendingGridEdit), false);

      await start();
      await editor.waitFor();
      await read.evaluate((button) => button.click());
      await page.waitForFunction((el) => el.gridActionCount === 3, current, { timeout: 3000 });
      assert.equal(await current.evaluate((el) => el.pendingGridEdit), false);
    } finally {
      await current.dispose();
    }
    assert.deepEqual(await form.evaluate((el) => el.data), initial);

    await start();
    await editor.fill('Replaced draft');
    await form.evaluate((el) => {
      const [first, ...remaining] = el.tableChanges.at(-1).applicants;
      el.data = { applicants: [{ ...first, name: 'Replaced by host' }, ...remaining] };
    });
    await editor.waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(
      await form.evaluate((el) => el.tableChanges.at(-1).applicants[0].name),
      'Replaced by host',
    );

    await start();
    await editor.fill('Moved draft');
    await form.evaluate((el) => {
      const applicants = el.tableChanges.at(-1).applicants;
      el.data = { applicants: [...applicants].reverse() };
    });
    await editor.press('Enter', { timeout: 3000 });
    const reordered = await form.elementHandle();
    try {
      await page.waitForFunction(
        (el) => el.tableChanges.at(-1).applicants[1].name === 'MOVED DRAFT',
        reordered,
        { timeout: 3000 },
      );
    } finally {
      await reordered.dispose();
    }
    assert.equal(
      await form.evaluate((el) => el.tableChanges.at(-1).applicants[0].name),
      initial.applicants[1].name,
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testTablePagination(page, tag) {
  await testTableTranslations(page, tag);
  await testTableAddAfterFlush(page, tag);
  await testOrdinaryPagination(page, tag);
  await testTableErrorAfterEdit(page, tag);
  await testPageDefaults(page, tag);
  await testPendingTableEdit(page, tag, false);
  if (tag.endsWith('vuetify')) {
    await testTableAddAfterFlush(page, tag, true);
    await testGridPagination(page, tag);
    await testGridAutoPageSize(page, tag);
    await testGridErrorAfterEdit(page, tag);
    await testPendingTableEdit(page, tag, true);
    await testGridMutationPermissions(page, tag);
    await testNativeGridEditing(page, tag);
  }
}
