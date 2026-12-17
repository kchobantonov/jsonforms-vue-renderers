import assert from 'node:assert/strict';
import config from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/config.json' with { type: 'json' };
import data from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/data.json' with { type: 'json' };
import schema from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/schema.json' with { type: 'json' };
import fixture from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/uischema.json' with { type: 'json' };
import { mountTemplateForm } from './template-composition.mjs';
import { selectOneOf } from './oneof-select.mjs';

async function mount(page, tag, category, additions = {}) {
  const uischema = fixture.elements.find(({ label }) => label === category).elements.at(-1);
  await page.evaluate(
    ({ tag, config, data, schema, uischema, additions }) => {
      const element = Object.assign(document.createElement(tag), { config, data, schema });
      element.translations = { en: { 'collection.resizeColumn': 'Adjust {field} width' } };
      element.uischema = { ...uischema, options: { ...uischema.options, ...additions } };
      if (uischema.options.variant === 'ag-grid') {
        element.uischema.options.agGridOptions = {
          ...uischema.options.agGridOptions,
          ...additions.agGridOptions,
          onFirstDataRendered: ({ api }) => (element.columnGrid = api),
        };
      }
      element.columnChanges = [];
      element.addEventListener('change', ({ detail }) => {
        element.columnChanges.push((Array.isArray(detail) ? detail[0] : detail).data);
      });
      document.body.append(element);
    },
    { tag, config, data, schema, uischema, additions },
  );
  return page.locator(tag).last();
}

const fields = (form) => form.locator('[data-table-column]');
const fieldKeys = (form) =>
  fields(form).evaluateAll((list) => list.map((item) => item.dataset.tableColumn));
const measure = (form, field) =>
  form
    .locator(`[data-table-column="${field}"]`)
    .evaluate((cell) => cell.getBoundingClientRect().width);

export async function testTableColumnLabels(page, tag) {
  for (const grid of [false, true]) {
    const form = await mountTemplateForm(page, tag, {
      schema: {
        type: 'object',
        required: ['rows'],
        properties: {
          rows: {
            type: 'array',
            items: {
              type: 'object',
              required: ['name', 'code'],
              properties: {
                name: { $ref: '#/definitions/name' },
                code: { type: 'string' },
                note: { type: 'string' },
              },
            },
          },
        },
        definitions: { name: { type: 'string', title: 'Name', i18n: 'table.name' } },
      },
      uischema: {
        type: 'Control',
        scope: '#/properties/rows',
        options: {
          ...(grid ? { variant: 'ag-grid' } : { table: true }),
          columnDefs: [
            { field: 'name' },
            { field: 'code', headerName: 'Native code' },
            { field: 'note' },
          ],
          hideRequiredAsterisk: false,
          cells: { code: { hideRequiredAsterisk: true }, note: { hideRequiredAsterisk: false } },
        },
      },
      config: { hideRequiredAsterisk: true },
      translations: { bg: { 'table.name.label': 'Име' } },
      data: { rows: [{ name: 'Grace', code: 'A', note: 'Kept' }] },
    });
    const header = (name) => form.getByRole('columnheader', { name, exact: grid });
    const marker = (name) => header(name).locator('[data-jsonforms-required-column]');
    try {
      await marker('Name').waitFor();
      await header('Native code').waitFor();
      await header('Note').waitFor();
      assert.equal(await marker('Native code').count(), 0);
      assert.equal(await marker('Note').count(), 0);
      await form.evaluate((el) => {
        el.locale = 'bg';
        el.uischema = {
          ...el.uischema,
          options: {
            ...el.uischema.options,
            hideRequiredAsterisk: true,
            cells: { code: { hideRequiredAsterisk: false } },
          },
        };
      });
      await header('Име').waitFor();
      await marker('Native code').waitFor();
      assert.equal(await marker('Име').count(), 0);
      assert.equal(await marker('Note').count(), 0);
      await form.evaluate((el) => {
        el.config = { hideRequiredAsterisk: false };
        el.uischema = {
          ...el.uischema,
          options: {
            ...el.uischema.options,
            hideRequiredAsterisk: undefined,
            cells: {},
            columnDefs: [
              { field: 'name' },
              { field: 'code', scope: '#', headerName: 'Whole row' },
              { field: 'note' },
            ],
          },
        };
      });
      await marker('Име').waitFor();
      await header('Whole row').waitFor();
      assert.equal(await marker('Whole row').count(), 0);
      assert.deepEqual(await form.evaluate((el) => el.latestData), {
        rows: [{ name: 'Grace', code: 'A', note: 'Kept' }],
      });
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}

async function waitWidth(handle, width) {
  await handle.and(handle.page().locator(`[aria-valuenow="${width}"]`)).waitFor();
}

async function testOrdinaryColumns(page, tag) {
  const form = await mount(page, tag, 'Normal table');
  const email = form.getByRole('separator', { name: 'Adjust Email width' });
  await email.waitFor();
  assert.deepEqual(await fieldKeys(form), ['name', 'email', 'experience', 'contact']);
  assert.equal(await measure(form, 'name'), 180);
  assert.equal(await measure(form, 'email'), 220);
  assert.equal(await email.getAttribute('aria-valuemin'), '220');
  assert.equal(await email.getAttribute('aria-valuemax'), '360');
  await email.press('End');
  await waitWidth(email, 360);
  assert.equal(await measure(form, 'email'), 360);
  await email.press('Home');
  await waitWidth(email, 220);
  assert.equal(await measure(form, 'email'), 220);
  await email.press('ArrowRight');
  await waitWidth(email, 228);
  assert.equal(await measure(form, 'email'), 228);

  await email.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await email.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 44, y + height / 2, { steps: 5 });
  await page.mouse.up();
  await waitWidth(email, 272);
  assert.equal(await measure(form, 'email'), 272);

  await form.getByRole('button', { name: 'Next page' }).click();
  const row = form.locator('[data-array-table-row="3"]');
  await row.waitFor();
  const name = row.getByRole('textbox').first();
  await name.fill('Edited using retained columns');
  await name.press('Tab');
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)].at(-1).columnChanges.at(-1)?.applicants[3]?.name ===
      'Edited using retained columns',
    tag,
  );
  assert.equal(await measure(form, 'email'), 272);

  await form.evaluate((el) => {
    el.shadowRoot.querySelector('table').dir = 'rtl';
  });
  await email.press('ArrowLeft');
  await waitWidth(email, 280);
  await email.press('ArrowRight');
  await waitWidth(email, 272);

  const numeric = row.locator('td:not([data-row-selection])').nth(2).locator('input');
  await numeric.fill('-');
  await email.scrollIntoViewIfNeeded();
  const rtl = await email.boundingBox();
  await page.mouse.move(rtl.x + rtl.width / 2, rtl.y + rtl.height / 2);
  await page.mouse.down();
  await page.mouse.move(rtl.x + rtl.width / 2 - 24, rtl.y + rtl.height / 2, { steps: 4 });
  await page.mouse.up();
  await waitWidth(email, 296);
  assert.equal(await numeric.inputValue(), '-');
  assert.equal(
    await form.evaluate((el) => el.columnChanges.at(-1).applicants[3].experience),
    data.applicants[3].experience,
  );

  await form.evaluate((el) => {
    el.uischema = { ...el.uischema, options: { ...el.uischema.options, columnDefs: [] } };
  });
  await fields(form).first().waitFor({ state: 'detached' });
  await form.locator('[data-array-table-row]').first().getByRole('button').first().waitFor();
  assert.equal(
    await form
      .locator('[data-array-table-row]')
      .first()
      .locator('td:not([data-row-selection])')
      .count(),
    1,
  );
  await form.evaluate((el) => el.remove());

  const automatic = await mount(page, tag, 'Normal table', { columnDefs: undefined });
  await automatic.evaluate((el) => {
    const schema = el.schema;
    const { name, email, experience, notes } = schema.properties.applicants.items.properties;
    const items = {
      ...schema.properties.applicants.items,
      properties: { name, email, experience, notes },
    };
    el.schema = {
      ...schema,
      properties: { applicants: { ...schema.properties.applicants, items } },
    };
    el.uischema = { type: 'Control', scope: '#/properties/applicants' };
  });
  const automaticName = automatic.getByRole('separator', { name: 'Adjust Name width' });
  await automaticName.waitFor();
  assert.ok((await fieldKeys(automatic)).includes('notes'));
  await automaticName.press('Home');
  await waitWidth(automaticName, 48);
  assert.equal(await measure(automatic, 'name'), 48);
  await automatic.evaluate((el) => el.remove());
}

export async function testGridColumnVariants(page, tag) {
  await testGridColumns(page, tag);
  await testGridArrayVariants(page, tag);
}

async function testGridColumns(page, tag) {
  const form = await mount(page, tag, 'Native overrides win');
  await form.getByRole('columnheader', { name: 'Applicant', exact: true }).waitFor();
  await page.waitForFunction((tag) => [...document.querySelectorAll(tag)].at(-1).columnGrid, tag);
  const grid = await form.evaluate((element) => {
    const api = element.columnGrid;
    return {
      columns: api
        .getColumnState()
        .filter(
          ({ colId }) => !['ag-Grid-SelectionColumn', 'jsonforms-row-details'].includes(colId),
        )
        .map(({ colId, width, sort }) => [colId, width, sort]),
      group: api.getColumnDefs()[0].children.map(({ field }) => field),
      maximumExperience: api.getDisplayedRowAtIndex(0).data.experience,
      perPage: api.paginationGetPageSize(),
    };
  });
  assert.deepEqual(grid.columns, [
    ['email', 260, null],
    ['name', 190, null],
    ['experience', 180, 'desc'],
    ['contact', 180, null],
  ]);
  assert.deepEqual(grid.group, ['email', 'name']);
  assert.equal(
    grid.maximumExperience,
    Math.max(...data.applicants.map(({ experience }) => experience)),
  );
  assert.equal(grid.perPage, 2);
  await form.locator('.ag-center-cols-container [col-id="email"] input').first().waitFor();
  await form.evaluate((el) => el.remove());

  const native = await mount(page, tag, 'AG Grid: portable');
  await page.waitForFunction((tag) => [...document.querySelectorAll(tag)].at(-1).columnGrid, tag);
  const portable = await native.evaluate((el) =>
    el.columnGrid
      .getColumnState()
      .filter(({ colId }) => !['ag-Grid-SelectionColumn', 'jsonforms-row-details'].includes(colId))
      .map(({ colId, width }) => [colId, width]),
  );
  assert.deepEqual(portable, [
    ['name', 180],
    ['email', 220],
    ['experience', 160],
    ['contact', 180],
  ]);
  await native.evaluate((el) => {
    const uischema = el.uischema;
    const columnDefs = [
      {
        headerName: 'Computed',
        children: [
          {
            colId: 'emailHost',
            headerName: 'Email host',
            valueGetter: ({ data }) => data.email.split('@')[1],
          },
          {
            field: 'name',
            cellRenderer: ({ value }) => `Native renderer for ${value}`,
          },
        ],
      },
    ];
    el.uischema = {
      ...uischema,
      options: {
        ...uischema.options,
        agGridOptions: { ...uischema.options.agGridOptions, columnDefs },
      },
    };
  });
  await native.getByText('example.com', { exact: true }).first().waitFor();
  await native.getByText('Native renderer for Alex Rivera', { exact: true }).waitFor();
  await native.evaluate((el) => {
    const uischema = el.uischema;
    el.uischema = {
      ...uischema,
      options: {
        ...uischema.options,
        agGridOptions: { ...uischema.options.agGridOptions, columnDefs: [] },
      },
    };
  });
  await page.waitForFunction(
    (tag) =>
      [...document.querySelectorAll(tag)]
        .at(-1)
        .columnGrid.getColumnDefs()
        .every(({ colId }) => colId === 'jsonforms-row-details'),
    tag,
  );
  await native.evaluate((el) => el.remove());

  const unpaged = await mount(page, tag, 'Native pagination off');
  await page.waitForFunction((tag) => [...document.querySelectorAll(tag)].at(-1).columnGrid, tag);
  assert.deepEqual(
    await unpaged.evaluate((el) => [
      el.columnGrid.getGridOption('pagination'),
      el.columnGrid.getDisplayedRowCount(),
    ]),
    [false, data.applicants.length],
  );
  assert.equal(await unpaged.getByRole('navigation', { name: 'Pagination' }).count(), 0);
  await unpaged.evaluate((el) => el.remove());
}

async function testGridArrayVariants(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        choices: {
          type: 'array',
          uniqueItems: true,
          items: { type: 'string', enum: ['One', 'Two'] },
        },
        flexible: { type: 'array', items: { title: 'Flexible item' } },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: ['choices', 'flexible'].map((name) => ({
        type: 'Control',
        scope: `#/properties/${name}`,
        options: { variant: 'ag-grid' },
      })),
    },
    data: { choices: ['One'], flexible: [{ note: 'Original' }] },
  });
  try {
    const grids = form.locator('.ag-root');
    await grids.nth(1).waitFor();
    assert.equal(await grids.count(), 2);
    const choice = grids.first().locator('.ag-center-cols-container').getByRole('combobox').first();
    if (await choice.evaluate((element) => element instanceof HTMLSelectElement)) {
      await choice.selectOption({ label: 'Two' });
    } else {
      await selectOneOf(page, choice, 'Two');
    }
    await page.waitForFunction(
      (tag) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.choices?.[0] === 'Two',
      tag,
    );

    await grids.last().getByRole('button', { name: 'Edit Flexible item', exact: true }).click();
    const dialog = form.getByRole('dialog', { name: 'Edit Flexible item' });
    await dialog.getByRole('button', { name: 'Show primitive values' }).click();
    await dialog.getByRole('textbox', { name: 'Search tree...', exact: true }).fill('note');
    await dialog.getByText('note', { exact: true }).filter({ visible: true }).first().waitFor();
    if (tag.endsWith('shadcn')) {
      await dialog.getByRole('treeitem', { name: 'note', exact: true }).press('Enter');
    } else {
      await dialog.getByText('note', { exact: true }).filter({ visible: true }).first().click();
    }
    const note = dialog.getByRole('textbox', { name: 'note', exact: true });
    await note.fill('Edited');
    await note.press('Tab');
    await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.waitForFunction(
      (tag) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.flexible?.[0]?.note === 'Edited',
      tag,
    );
    assert.deepEqual(await form.evaluate((element) => element.latestErrors), []);
  } finally {
    await form.evaluate((element) => element.remove());
  }
}

export async function testTableColumns(page, tag) {
  await testTableColumnLabels(page, tag);
  await testOrdinaryColumns(page, tag);
  await testGridColumnVariants(page, tag);
}
