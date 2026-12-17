// @vitest-environment jsdom
import {
  rankWith,
  uiTypeIs,
  UPDATE_DATA,
  type ControlElement,
  type Middleware,
} from '@jsonforms/core';
import { JsonForms, rendererProps, useJsonFormsArrayControl } from '@jsonforms/vue';
import { flushPromises, mount } from '@vue/test-utils';
import type { GridApi } from 'ag-grid-community';
import { defineComponent, h, markRaw, shallowRef } from 'vue';
import { expect, it, vi } from 'vitest';
import { useGridTablePages } from '../src/ag-grid/gridTablePages';
import { useRowDetails } from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps the current page when a host update follows a rejected add', async () => {
  const goToPage = vi.fn();
  const expand = vi.fn();
  const rejectChanges = vi.fn<Middleware>((state, action, reducer) =>
    action.type === UPDATE_DATA ? state : reducer(state, action),
  );
  const renderer = defineComponent({
    props: rendererProps<ControlElement>(),
    setup(props) {
      const { control, addItem } = useJsonFormsArrayControl(props);
      const grid = shallowRef({
        paginationGetRowCount: () => control.value.data.length,
        getDisplayedRowAtIndex: (index: number) => ({ sourceRowIndex: index }),
        paginationGetPageSize: () => 1,
        paginationGoToPage: goToPage,
        ensureIndexVisible: vi.fn(),
      } as unknown as GridApi);
      const paging = useGridTablePages(
        control,
        shallowRef({}),
        grid,
        useRowDetails(control),
        expand,
      );
      return () =>
        h('div', [
          h(
            'button',
            {
              onClick: () =>
                paging.addAndReveal(addItem(control.value.path, 'New item'), () => true),
            },
            'Add',
          ),
          h('button', { onClick: () => paging.syncRows(grid.value) }, 'Refresh grid'),
        ]);
    },
  });
  const view = mount(JsonForms, {
    props: {
      schema: { type: 'array', items: { type: 'string' } },
      uischema: { type: 'Control', scope: '#', options: { pagination: { pageSize: 1 } } },
      data: ['First item'],
      renderers: markRaw([{ tester: rankWith(10, uiTypeIs('Control')), renderer }]),
      middleware: rejectChanges,
    },
  });
  try {
    await view.findAll('button')[0].trigger('click');
    await flushPromises();
    expect(rejectChanges.mock.calls.map(([, action]) => action.type)).toContain(UPDATE_DATA);
    await view.setProps({ data: ['First item', 'Host item'] });
    await view.findAll('button')[1].trigger('click');
    expect(expand).not.toHaveBeenCalled();
    expect(goToPage).not.toHaveBeenCalled();
  } finally {
    view.unmount();
  }
});
