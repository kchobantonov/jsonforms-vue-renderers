// @vitest-environment jsdom
import type { ControlElement } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import {
  useArrayTablePages,
  resolveArrayPagination,
  resolvePageChoices,
  resolvePageSize,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('uses the whole scoped or local pagination setting and preserves an authored size', () => {
  const config = {
    pagination: false,
    jsonformsExtended: { array: { pagination: { pageSize: 3, pageSizeOptions: [2, 4, 4] } } },
  };
  const configured = resolveArrayPagination(undefined, config);
  expect(resolvePageSize(configured)).toBe(3);
  expect(resolvePageChoices(configured, 3)).toEqual([2, 3, 4]);
  expect(resolvePageChoices(configured, 4, 3)).toEqual([2, 3, 4]);
  const local = resolveArrayPagination({ pageSize: 6 }, config);
  expect(resolvePageChoices(local, 6)).toEqual([5, 6, 10, 25, 50]);
  expect(resolveArrayPagination(false, config)).toBe(false);
  expect(
    resolveArrayPagination(true, { jsonformsExtended: { array: { pagination: false } } }),
  ).toBe(true);
  expect(resolveArrayPagination(undefined, { pagination: false })).toBe(true);
  expect(resolveArrayPagination(undefined, undefined, false)).toBe(false);
  expect(resolveArrayPagination(undefined, config, false)).toEqual(configured);
  expect(resolveArrayPagination(true, undefined, false)).toBe(true);
});

it('keeps a blocked draft on its page and rejects navigation to a replaced collection', async () => {
  const control = ref({
    path: 'items',
    data: [1, 2, 3, 4, 5, 6],
    uischema: { type: 'Control', scope: '#/properties/items' } as ControlElement,
  });
  const blocked = ref(true);
  let pages!: ReturnType<typeof useArrayTablePages>;
  const app = mount(
    {
      setup() {
        usePendingEdits().register({ cancel: () => {}, isBlocked: () => blocked.value });
        pages = useArrayTablePages(control, () => undefined);
        return () => h('div', pages.visibleRows.value.join(','));
      },
    },
    { global: { provide: { jsonforms: {} } } },
  );
  await pages.goToPage(1);
  expect(app.text()).toBe('0,1,2,3,4');
  blocked.value = false;
  const staleNavigation = pages.goToPage(1);
  control.value.path = 'other';
  await staleNavigation;
  expect(app.text()).toBe('0,1,2,3,4');
  await pages.goToPage(1);
  expect(app.text()).toBe('5');
  control.value.data = [1, 2];
  await nextTick();
  expect(app.text()).toBe('0,1');
  app.unmount();
});
