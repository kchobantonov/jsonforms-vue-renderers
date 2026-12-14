// @vitest-environment jsdom
import type { JsonSchema } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { computed, defineComponent, h, provide, reactive } from 'vue';
import { expect, it, vi } from 'vitest';
import { useMixedJsonDraft, usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps the written formatting, handles external replacement, and rechecks edit permissions', async () => {
  const schema: JsonSchema = { type: ['object', 'null'] };
  const control = reactive({
    data: null as unknown,
    schema,
    rootSchema: schema,
    uischema: { type: 'Control', scope: '#', options: { structuredLayout: 'code' } },
    enabled: true,
    visible: true,
    readonly: false,
    path: 'record',
  });
  const form = reactive({
    core: { data: {} },
    i18n: { translate: (_key: string, fallback: string) => fallback },
  });
  const commit = vi.fn((_path: string, value: unknown) => {
    control.data = value;
  });
  let draft!: ReturnType<typeof useMixedJsonDraft>;
  let pending!: ReturnType<typeof usePendingEdits>;
  const editor = defineComponent(() => {
    draft = useMixedJsonDraft(
      computed(() => control),
      commit,
    );
    pending = usePendingEdits();
    return () => h('input');
  });
  const wrapper = mount(
    defineComponent(() => {
      provide('jsonforms', form);
      return () => h(editor);
    }),
  );
  try {
    expect(draft.text.value).toBe('null');
    draft.update('{ "name": "first" }');
    expect(commit).toHaveBeenLastCalledWith('record', { name: 'first' });
    expect(draft.text.value).toBe('{ "name": "first" }');
    draft.update('{ "name":');
    expect(draft.message.value).toBe('Enter valid JSON.');
    expect(pending.blocked.value).toBe(true);
    expect(await pending.resolve()).toBe(false);
    expect(control.data).toEqual({ name: 'first' });

    control.data = { name: 'external' };
    expect(draft.text.value).toContain('"external"');
    expect(pending.blocked.value).toBe(false);
    control.readonly = true;
    draft.update('null');
    expect(commit).toHaveBeenCalledTimes(1);
    control.readonly = false;
    draft.update('null');
    expect(commit).toHaveBeenLastCalledWith('record', null);
    expect(draft.text.value).toBe('null');
  } finally {
    wrapper.unmount();
  }
});
