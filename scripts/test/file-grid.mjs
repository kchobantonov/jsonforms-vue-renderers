import assert from 'node:assert/strict';

export async function testFileGridOperations(page, tag) {
  if (!tag.endsWith('vuetify')) return;
  const rows = [
    {
      title: 'first',
      files: [
        'data:image/png;filename=zulu%20logo.png;base64,YQ==',
        'data:image/png;filename=second%20image.png;base64,Yg==',
      ],
    },
    { title: 'second', files: ['data:image/png;base64,bmFtZWxlc3M='] },
    { title: 'third', files: ['data:image/png;filename=alpha.png;base64,Yw=='] },
  ];
  for (const override of ['none', 'default', 'column']) {
    await page.evaluate(
      ({ tag, rows, override }) => {
        const form = document.createElement(tag);
        form.schema = {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              files: { type: 'array', items: { $ref: '#/definitions/attachment' } },
            },
          },
          definitions: { attachment: { type: 'string', format: 'uri' } },
        };
        const columnOptions = {
          filterValueGetter: ({ data, column }) =>
            column.getColId() === 'files' ? (data.files?.join(' ') ?? '') : data.title,
          comparator: (_left, _right, a, b) => a.data.title.localeCompare(b.data.title),
        };
        form.uischema = {
          type: 'Control',
          scope: '#',
          options: {
            variant: 'ag-grid',
            cells: { files: { format: 'file' } },
            agGridOptions: {
              defaultColDef: override === 'default' ? columnOptions : undefined,
              columnDefs: [
                { field: 'title' },
                {
                  field: 'files',
                  ...(override === 'column' && {
                    ...columnOptions,
                    getQuickFilterText: ({ data }) => `attachment-${data.title}`,
                  }),
                },
              ],
              onFirstDataRendered: ({ api }) => {
                form.testGrid = api;
              },
            },
          },
        };
        form.data = rows;
        form.addEventListener('change', ({ detail }) => {
          form.latestData = (Array.isArray(detail) ? detail[0] : detail).data;
        });
        document.body.append(form);
      },
      { tag, rows, override },
    );
    const form = page.locator(tag).last();
    try {
      await form.getByRole('columnheader', { name: 'Files' }).waitFor();
      const element = await form.elementHandle();
      try {
        await page.waitForFunction((el) => el.testGrid?.getDisplayedRowCount() === 3, element);
      } finally {
        await element.dispose();
      }
      const result = await form.evaluate(async (el) => {
        const api = el.testGrid;
        const titles = () =>
          Array.from(
            { length: api.getDisplayedRowCount() },
            (_, index) => api.getDisplayedRowAtIndex(index).data.title,
          );
        api.applyColumnState({ state: [{ colId: 'files', sort: 'asc' }] });
        const sorted = titles();
        const quick = ['zulu logo.png', 'second image.png', 'bmFtZWxlc3M=', 'attachment-third'].map(
          (query) => {
            api.setGridOption('quickFilterText', query);
            return titles();
          },
        );
        api.setGridOption('quickFilterText', '');
        await api.setColumnFilterModel('files', {
          filterType: 'text',
          type: 'contains',
          filter: 'bmFtZWxlc3M=',
        });
        api.onFilterChanged();
        return { sorted, quick, column: titles(), data: el.latestData };
      });
      const nativeSort =
        override === 'none' ? ['second', 'third', 'first'] : ['first', 'second', 'third'];
      assert.deepEqual(result.sorted, nativeSort, `${override} sort`);
      const quick =
        override === 'column' ? [[], [], [], ['third']] : [['first'], ['first'], [], []];
      assert.deepEqual(result.quick, quick, `${override} Quick Filter`);
      assert.deepEqual(result.column, override === 'none' ? [] : ['second']);
      assert.deepEqual(result.data, rows);
    } finally {
      await form.evaluate((el) => el.remove());
    }
  }
}
