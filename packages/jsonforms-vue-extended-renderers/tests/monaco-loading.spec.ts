// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import MonacoEditor from '../src/components/MonacoEditor.vue';

vi.mock('monaco-editor/esm/vs/editor/editor.main.js', () => {
  throw new Error('Editor chunk unavailable');
});

it('announces an editor load failure without exposing a dead maximize control', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const wrapper = mount(MonacoEditor, { props: { modelValue: 'keep the current value' } });
  try {
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe('Code editor could not be loaded.');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  } finally {
    wrapper.unmount();
    warn.mockRestore();
  }
});

it('uses the host locale catalog for its loading failure', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const wrapper = mount(MonacoEditor, {
    props: { modelValue: 'existing' },
    global: {
      provide: {
        jsonforms: {
          i18n: {
            translate: (key: string) =>
              key === 'editor.loadError' ? 'Редакторът не е зареден' : undefined,
          },
        },
      },
    },
  });
  try {
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe('Редакторът не е зареден');
  } finally {
    wrapper.unmount();
    warn.mockRestore();
  }
});
