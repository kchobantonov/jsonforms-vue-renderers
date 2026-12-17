// @vitest-environment jsdom
import type { ControlElement } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import {
  useArrayTablePages,
  resolveArrayPagination,
  resolvePageChoices,
  resolvePageSize,
  usePendingEdits,
  useArrayCollectionPages,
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

it.each(['revealFirstError', 'revealIssue'] as const)(
  '%s drops an error target that the host replaces during edit settlement',
  async (reveal) => {
    const control = ref({
      path: 'items',
      data: [{ name: 'First' }, { name: 'Original' }],
      uischema: {
        type: 'Control',
        scope: '#/properties/items',
        options: { pagination: { pageSize: 1 } },
      } as ControlElement,
    });
    const error = {
      instancePath: '/items/1/name',
      schemaPath: '#/properties/items/items/properties/name',
      keyword: 'host',
      params: {},
    };
    const focus = vi.fn();
    let pages!: ReturnType<typeof useArrayCollectionPages>;
    const view = mount(
      {
        setup() {
          usePendingEdits().register({
            cancel: () => {},
            async flush() {
              await nextTick();
              control.value.data[1] = { name: 'Replacement' };
            },
          });
          pages = useArrayCollectionPages(control, true, focus);
          return () => null;
        },
      },
      { global: { provide: { jsonforms: { core: { additionalErrors: [error] } } } } },
    );
    try {
      if (reveal === 'revealIssue') await pages.revealIssue('1');
      else await pages.revealFirstError(1);
      expect(control.value.data[1]).toEqual({ name: 'Replacement' });
      expect(pages.page.value).toBe(0);
      expect(focus).not.toHaveBeenCalled();
    } finally {
      view.unmount();
    }
  },
);

it.each([
  ['revealFirstError', true],
  ['revealFirstError', false],
  ['revealIssue', true],
  ['revealIssue', false],
] as const)('%s follows a moved item when its error remains: %s', async (reveal, invalid) => {
  const control = ref({
    path: 'items',
    data: [{ name: 'First' }, { name: 'Invalid' }, { name: 'Last' }],
    uischema: {
      type: 'Control',
      scope: '#/properties/items',
      options: { pagination: { pageSize: 1 } },
    } as ControlElement,
  });
  const error = {
    instancePath: '/items/1/name',
    schemaPath: '#/properties/items/items/properties/name',
    keyword: 'host',
    params: {},
  };
  const form = ref({ core: { additionalErrors: [error] } });
  const focus = vi.fn();
  let pages!: ReturnType<typeof useArrayCollectionPages>;
  const view = mount(
    {
      setup() {
        usePendingEdits().register({
          cancel: () => {},
          flush() {
            const [first, target, last] = control.value.data;
            control.value.data = [first, last, target];
            form.value.core.additionalErrors = invalid
              ? [{ ...error, instancePath: '/items/2/name' }]
              : [];
          },
        });
        pages = useArrayCollectionPages(control, true, focus, undefined, (index) => {
          const target = control.value.data[index];
          return () => control.value.data.indexOf(target);
        });
        return () => null;
      },
    },
    { global: { provide: { jsonforms: form.value } } },
  );
  try {
    if (reveal === 'revealIssue') await pages.revealIssue('1');
    else await pages.revealFirstError(1);
    expect(pages.page.value).toBe(invalid ? 2 : 0);
    expect(focus.mock.calls).toEqual(invalid ? [['2']] : []);
  } finally {
    view.unmount();
  }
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
