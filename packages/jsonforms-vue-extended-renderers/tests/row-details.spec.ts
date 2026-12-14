// @vitest-environment jsdom
import {
  coreReducer,
  createAjv,
  type ControlElement,
  type CoreActions,
  type JsonFormsCore,
  update,
} from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { nextTick, reactive, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { useRowDetails } from '@chobantonov/jsonforms-vue-renderer-common';

const element: ControlElement = { type: 'Control', scope: '#' };
const itemSchema = { type: 'object', properties: { name: { type: 'string' } } };
const first = { name: 'First' };
const second = { name: 'Second' };

function setup(presentation: 'dialog' | 'panel') {
  const schema = { type: 'array', items: itemSchema };
  const control = ref({
    path: '',
    enabled: true,
    readonly: false,
    schema: itemSchema,
    rootSchema: schema,
    uischema: { ...element, options: { rowDetail: { presentation } } },
  }) as Parameters<typeof useRowDetails>[0];
  const itemLayout = { type: 'VerticalLayout', elements: [element] };
  const form = reactive({
    core: { schema, data: [first, second], ajv: createAjv() } as JsonFormsCore,
    uischemas: [{ tester: () => 2, uischema: itemLayout }],
  });
  const dispatch = (action: CoreActions) => {
    form.core = coreReducer(form.core, action);
  };
  let details!: ReturnType<typeof useRowDetails>;
  const wrapper = mount(
    {
      setup() {
        details = useRowDetails(control);
        return () => null;
      },
    },
    { global: { provide: { jsonforms: form, dispatch } } },
  );
  return { form, control, wrapper, details, itemLayout, dispatch };
}

describe('whole-row detail selection', () => {
  it('uses registered item detail, preserves panel selection under movement, and drops a replacement', async () => {
    const { details, form, itemLayout, wrapper } = setup('panel');
    await details.select(0);
    expect(details.layout.value).toEqual(itemLayout);
    expect(details.rowPath.value).toBe('0');
    form.core = { ...form.core, data: [second, first] };
    expect(details.rowPath.value).toBe('1');
    await details.toggle();
    expect(details.visible.value).toBe(false);
    expect(details.selectedIndex.value).toBe(1);
    form.core = { ...form.core, data: [second, { ...first }] };
    expect(details.selectedIndex.value).toBeUndefined();
    wrapper.unmount();
  });

  it('commits one whole value at its moved source index and ignores stale draft writes', async () => {
    const { details, form, dispatch, wrapper } = setup('dialog');
    await Promise.all([details.select(0), details.select(1)]);
    expect(details.rowPath.value).toBe('0');
    form.core = { ...form.core, data: [second, first] };
    details.draft.value = {
      resolve: async () => true,
      cancel() {},
      value: () => ({ name: 'Edited' }),
    };
    await details.apply();
    expect(form.core.data).toEqual([second, { name: 'Edited' }]);
    expect(details.dialog.value).toBeUndefined();

    await details.select(1);
    details.draft.value = {
      resolve: async () => {
        dispatch(update('1', () => ({ name: 'Replaced during flush' })));
        await nextTick();
        return true;
      },
      cancel() {},
      value: () => ({ name: 'Stale' }),
    };
    await details.apply();
    expect(details.stale.value).toBe(true);
    expect(form.core.data[1].name).toBe('Replaced during flush');
    wrapper.unmount();
  });

  it('keeps the replacement editor open when an earlier draft finishes flushing', async () => {
    const { details, form, wrapper } = setup('dialog');
    try {
      await details.select(0);
      let settle!: (ok: boolean) => void;
      const flushing = new Promise<boolean>((resolve) => {
        settle = resolve;
      });
      details.draft.value = {
        resolve: () => flushing,
        cancel() {},
        value: () => ({ name: 'Old editor' }),
      };
      const applying = details.apply();
      details.draft.value = {
        resolve: async () => true,
        cancel() {},
        value: () => ({ name: 'New editor' }),
      };
      settle(true);
      await applying;
      expect(details.dialog.value).toBeDefined();
      expect(form.core.data).toEqual([first, second]);

      await details.apply();
      expect(details.dialog.value).toBeUndefined();
      expect(form.core.data).toEqual([{ name: 'New editor' }, second]);
    } finally {
      wrapper.unmount();
    }
  });

  it('ignores non-integer selection and mutation indices', async () => {
    const { details, wrapper } = setup('dialog');
    try {
      const changed: number[] = [];
      for (const index of [NaN, Infinity, -1, 0.5, 2]) {
        await details.select(index);
        expect(details.dialog.value).toBeUndefined();
        await details.mutate(index, (target) => changed.push(target));
      }
      expect(changed).toEqual([]);
    } finally {
      wrapper.unmount();
    }
  });
});
