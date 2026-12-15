import {
  assertCollectionPageSize,
  assertCollectionPageSizes,
  changeCollectionPageSize,
} from './collection-pager.mjs';
import assert from 'node:assert/strict';
import schema from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/schema.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/data.json' with { type: 'json' };
import fixture from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/uischema.json' with { type: 'json' };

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

async function testOrdinaryPagination(page, tag) {
  const form = await mount(page, tag, {
    config: { pagination: false, jsonformsExtended: { array: { pagination: false } } },
    options: { confirmation: { delete: 'never' } },
  });
  const rows = ordinaryRows(form);
  await pager(form).getByText('Page 1 of 3', { exact: true }).waitFor();
  assert.equal(await rows.count(), 5);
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
  const name = rows.first().locator('input').first();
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
  await rows
    .last()
    .getByRole('button', { name: /^(Remove item|Delete)/ })
    .click();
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
  const rows = ordinaryRows(form);
  await pager(form).getByText('Page 1 of 3', { exact: true }).waitFor();
  assert.equal(await rows.count(), 5);
  await form.evaluate((el) => {
    el.config = {
      jsonformsExtended: { array: { pagination: { pageSize: 2, pageSizeOptions: [4, 8] } } },
    };
  });
  await pager(form).getByText('Page 1 of 6', { exact: true }).waitFor();
  const size = pager(form).getByRole('combobox', { name: 'Items per page' });
  await assertCollectionPageSize(size, 2);
  await assertCollectionPageSizes(page, size, [2, 4, 8]);
  await form.evaluate((el) => {
    el.uischema = { ...el.uischema, options: { ...el.uischema.options, pagination: false } };
  });
  await pager(form).waitFor({ state: 'hidden' });
  assert.equal(await rows.count(), 12);
  await form.evaluate((el) => el.remove());
}

async function testGridPagination(page, tag) {
  const form = await mount(page, tag, {
    options: {
      variant: 'ag-grid',
      pagination: { pageSize: 6, pageSizeOptions: [6, 12] },
      agGridOptions: { paginationPageSize: 2, paginationPageSizeSelector: [2, 4, 12] },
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
  await form.getByRole('button', { name: /^Add/ }).click();
  await pager(form).getByText('Page 4 of 4', { exact: true }).waitFor();
  assert.equal(await form.evaluate((el) => el.pagingGrid.paginationGetRowCount()), 13);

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
  await form.locator('.ag-row[row-index="0"]').waitFor();
  assert.equal(await form.evaluate((el) => el.pagingGrid.paginationGetRowCount()), 13);
  await form.evaluate((el) => el.remove());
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

async function testGridMutationPermissions(page, tag) {
  const initial = { applicants: data.applicants.slice(0, 2) };
  const form = await mount(page, tag, {
    data: initial,
    config: { separateReadonlyFromDisabled: true },
    options: { variant: 'ag-grid', showSortButtons: true },
  });
  const add = form.getByRole('button', { name: /^Add/ });
  const drag = form.locator('.ag-row-drag').first();
  const move = () =>
    form.evaluate((el) => {
      const api = el.pagingGrid;
      api.dispatchEvent({
        type: 'rowDragEnd',
        api,
        node: api.getDisplayedRowAtIndex(0),
        overNode: api.getDisplayedRowAtIndex(1),
      });
    });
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
      applicants: [...initial.applicants].reverse(),
    });
    await form.evaluate((el) => {
      el.uischema = { ...el.uischema, options: { ...el.uischema.options, disableAdd: false } };
    });
    assert.equal(await add.isEnabled(), true);
    await add.click();
    await form.locator('.ag-center-cols-container .ag-row').nth(2).waitFor();
    assert.equal(await form.evaluate((el) => el.tableChanges.at(-1).applicants.length), 3);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testTablePagination(page, tag) {
  await testOrdinaryPagination(page, tag);
  await testPageDefaults(page, tag);
  await testPendingTableEdit(page, tag, false);
  if (tag.endsWith('vuetify')) {
    await testGridPagination(page, tag);
    await testPendingTableEdit(page, tag, true);
    await testGridMutationPermissions(page, tag);
  }
}
