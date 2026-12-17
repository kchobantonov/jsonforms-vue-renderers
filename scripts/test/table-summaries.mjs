import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };

const search = behavior.find(({ id }) => id === 'port-summary-search');
const summaryLabel = {
  type: 'Label',
  text: '**{city}** · {title}',
  options: {
    markup: 'markdown',
    interpolate: true,
    textParams: { city: '{item.contact.city}', title: '{data.title}' },
  },
};

async function mount(page, tag, grid, blockMarkup = false) {
  await page.evaluate(
    ({ tag, grid, rows, summaryLabel, blockMarkup }) => {
      const form = document.createElement(tag);
      form.schema = {
        type: 'object',
        properties: {
          title: { type: 'string' },
          rows: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                contact: {
                  type: 'object',
                  title: 'Contact',
                  properties: { city: { type: 'string' } },
                },
                name: { type: 'string', minLength: 4 },
                note: { type: 'string', minLength: 4 },
                attachment: { type: 'string' },
              },
            },
          },
        },
      };
      form.data = {
        title: 'Directory',
        rows: rows.map((row, index) => ({
          ...row,
          name: 'Applicant ' + index,
          note: index ? 'x' : 'valid',
          attachment: `data:text/plain;filename=hidden-${index}.txt;base64,QQ==`,
        })),
      };
      form.config = {
        showEmptyButton: true,
        showRemoveButton: true,
        showTypeIndicator: true,
        jsonformsExtended: {
          dynamicValues: { enabled: true },
          ...(blockMarkup
            ? { markup: { markdown: { profile: 'extended', allowHtml: true } } }
            : {}),
        },
      };
      form.validationMode = 'ValidateAndShow';
      form.uischema = {
        type: 'Control',
        scope: '#/properties/rows',
        options: {
          table: true,
          ...(grid ? { variant: 'ag-grid' } : {}),
          columnDefs: [
            { field: 'contact' },
            { field: 'name', headerName: 'Name label' },
            { field: 'attachment' },
            { field: 'readableName', scope: '#', headerName: 'Applicant summary' },
            { field: 'editableName', scope: '#', headerName: 'Applicant details' },
          ],
          cells: {
            contact: { summary: summaryLabel },
            name: { summary: { type: 'Label', text: 'Scalar Label summary' } },
            attachment: {
              format: 'file',
              summary: { ...summaryLabel, text: `File record: ${summaryLabel.text}` },
            },
            readableName: {
              summary: {
                type: 'Label',
                text: '{name}',
                options: {
                  interpolate: true,
                  textParams: { name: '{item.name}' },
                },
              },
            },
            editableName: {
              summary: {
                type: 'Label',
                text: 'Details for {name}',
                options: {
                  interpolate: true,
                  textParams: { name: '{item.name}' },
                },
              },
              detail: {
                type: 'VerticalLayout',
                elements: [{ type: 'Control', scope: '#/properties/name' }],
              },
            },
          },
          agGridOptions: { onFirstDataRendered: ({ api }) => (form.summaryGrid = api) },
        },
      };
      form.summaryChanges = [];
      form.addEventListener('change', ({ detail: [change] }) =>
        form.summaryChanges.push(change.data),
      );
      document.body.append(form);
    },
    {
      tag,
      grid,
      rows: search.input.data,
      blockMarkup,
      summaryLabel: blockMarkup
        ? {
            ...summaryLabel,
            text: '<span>Office</span><blockquote>{city}</blockquote><span>Directory</span>',
          }
        : summaryLabel,
    },
  );
  return page.locator(tag).last();
}

async function testGridFilter(form, column) {
  const expected = search.expected.filterTextForFirstRow;
  const results = await form.evaluate(
    async ({ summaryGrid: api }, { expected, column }) => {
      await api.setColumnFilterModel(column, {
        filterType: 'text',
        type: 'contains',
        filter: expected,
      });
      api.onFilterChanged();
      const indices = [];
      api.forEachNodeAfterFilter((node) => indices.push(node.sourceRowIndex));
      const first = api.getDisplayedRowAtIndex(0);
      const value = first && api.getCellValue({ rowNode: first, colKey: column });
      await api.setColumnFilterModel(column, null);
      api.onFilterChanged();
      api.applyColumnState({
        state: [{ colId: column, sort: 'desc' }],
        defaultState: { sort: null },
      });
      return { indices, value, firstAfterSort: api.getDisplayedRowAtIndex(0).sourceRowIndex };
    },
    { expected, column },
  );
  assert.deepEqual(results, {
    indices: search.expected.matchingRowIndices,
    value: `${column === 'attachment' ? 'File record: ' : ''}${expected} · Directory`,
    firstAfterSort: 1,
  });
}

async function testGridAttachmentQuickFilter(form) {
  const matches = await form.evaluate(({ summaryGrid: api }) => {
    function matchingRows(phrase) {
      api.setGridOption('quickFilterText', phrase);
      const indices = [];
      api.forEachNodeAfterFilter((node) => indices.push(node.sourceRowIndex));
      return indices;
    }
    const label = matchingRows('File record: Boston');
    const filename = matchingRows('hidden-0.txt');
    api.setGridOption('quickFilterText', '');
    return { label, filename };
  });
  assert.deepEqual(matches, { label: search.expected.matchingRowIndices, filename: [] });
}

async function testGridBlockSummaryFilter(page, tag) {
  const form = await mount(page, tag, true, true);
  const summary = form
    .locator('[col-id="contact"] .jsonforms-table-label-summary')
    .filter({ hasText: 'Boston' });
  await summary
    .locator('blockquote')
    .filter({ hasText: /^Boston$/ })
    .waitFor({ timeout: 8000 });
  const values = await form.evaluate(async ({ summaryGrid: api }) => {
    await api.setColumnFilterModel('contact', {
      filterType: 'text',
      type: 'contains',
      filter: 'Boston Directory',
    });
    api.onFilterChanged();
    const matches = [];
    api.forEachNodeAfterFilter((rowNode) =>
      matches.push(api.getCellValue({ rowNode, colKey: 'contact' })),
    );
    return matches;
  });
  assert.deepEqual(values, ['Office Boston Directory']);
  await form.evaluate((el) => el.remove());
}

async function testTableSummary(page, tag, grid) {
  const form = await mount(page, tag, grid);
  const first = form
    .locator('.jsonforms-table-label-summary')
    .filter({ hasText: 'Boston' })
    .first();
  await first.locator('strong').getByText('Boston', { exact: true }).waitFor();
  await form.getByText('Applicant 1', { exact: true }).waitFor();
  assert.equal(await form.getByRole('button', { name: 'Edit Contact' }).count(), 0);
  const scalarSummary = form
    .locator('[data-composite-cell]')
    .filter({ hasText: 'Scalar Label summary' });
  await scalarSummary.first().waitFor();
  assert.equal(await scalarSummary.locator('[data-composite-type]').count(), 0);
  assert.equal(
    await form
      .locator('[data-composite-cell]')
      .filter({ hasText: 'Boston' })
      .locator('[data-composite-type]')
      .count(),
    1,
  );
  await first.locator('strong').click();
  assert.equal(await form.getByRole('dialog').count(), 0);
  if (grid) {
    await testGridFilter(form, 'attachment');
    await testGridAttachmentQuickFilter(form);
    await testGridFilter(form, 'contact');
    await form
      .locator('.ag-row[row-index="0"]:not(.ag-opacity-zero)')
      .getByText('Details for Applicant 1', { exact: true })
      .waitFor();
  }

  const rows = grid
    ? form.locator('.ag-row[row-index="0"]:not(.ag-opacity-zero)')
    : form.getByRole('row');
  const secondDetails = rows.filter({ hasText: 'Details for Applicant 1' });
  assert.equal(await secondDetails.locator('[aria-label^="Validation error:"]').count(), 0);
  const edit = secondDetails.getByRole('button', { name: /^Edit/ });
  await edit.click();
  const dialog = form.getByRole('dialog');
  const actions = dialog.locator('footer');
  assert.equal(await actions.getByRole('button', { name: 'Clear', exact: true }).count(), 0);
  assert.equal(await actions.getByRole('button', { name: 'Remove', exact: true }).count(), 0);
  const name = dialog.getByRole('textbox', { name: 'Name' });
  assert.equal(await name.inputValue(), 'Applicant 1');
  await form.evaluate((el) => {
    if (el.summaryGrid) {
      const api = el.summaryGrid;
      const refresh = api.refreshClientSideRowModel;
      el.summaryRefreshes = 0;
      api.refreshClientSideRowModel = (...args) => {
        el.summaryRefreshes += 1;
        return refresh.apply(api, args);
      };
    }
    el.additionalErrors = [
      {
        instancePath: '/rows/1/name',
        schemaPath: '#/name',
        keyword: 'host',
        params: {},
        message: 'Invalid name from the host',
      },
    ];
  });
  await form
    .locator('tr, [role="row"]')
    .filter({ hasText: 'Details for Applicant 1' })
    .locator('[aria-label*="Invalid name from the host"]')
    .first()
    .waitFor({ state: 'attached' });
  await form.evaluate((el) => (el.additionalErrors = []));
  if (grid) assert.equal(await form.evaluate((el) => el.summaryRefreshes), 0);
  await name.fill('Renamed');
  await form.getByRole('dialog').getByRole('button', { name: 'Apply', exact: true }).click();
  await rows.getByText('Details for Renamed', { exact: true }).first().waitFor();
  const recorded = await form.evaluate((el) => el.summaryChanges.at(-1));
  assert.equal(recorded.rows[0].name, 'Applicant 0');
  assert.equal(recorded.rows[1].name, 'Renamed');
  assert.equal(recorded.rows[1].contact.city, 'Seattle');

  await form.evaluate((el) => {
    const latest = el.summaryChanges.at(-1);
    el.data = { ...latest, title: 'Amended' };
  });
  await first.getByText(/Amended/).waitFor();
  if (grid) {
    const count = await form.evaluate(({ summaryGrid: api }) => {
      api.setGridOption('quickFilterText', 'Amended');
      return api.getDisplayedRowCount();
    });
    assert.equal(count, 2);
  }
  await form.evaluate((el) => (el.config = {}));
  await first.waitFor({ state: 'detached' });
  if (grid) {
    const count = await form.evaluate(({ summaryGrid: api }) => {
      api.setGridOption('quickFilterText', 'Seattle');
      return api.getDisplayedRowCount();
    });
    assert.equal(count, 0);
  }
  await form.evaluate((el) => el.remove());
}

export async function testTableSummaries(page, tag) {
  await testTableSummary(page, tag, false);
  if (tag.endsWith('vuetify')) {
    await testTableSummary(page, tag, true);
    await testGridBlockSummaryFilter(page, tag);
  }
}
