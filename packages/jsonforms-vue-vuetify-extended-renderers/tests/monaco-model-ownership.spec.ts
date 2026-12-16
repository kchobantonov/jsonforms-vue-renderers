import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { expect, it, vi } from 'vitest';
import { markRaw } from 'vue';
import VMonacoEditor from '../src/components/VMonacoEditor/VMonacoEditor.vue';

vi.mock('../src/util/monaco-setup', () => ({}));
vi.mock('monaco-editor/esm/vs/editor/common/languages.js', () => ({ TokenizationRegistry: {} }));
const editor = vi.hoisted(() => {
  let id = 0;
  const subscribe = () => ({ dispose: vi.fn() });
  const createModel = vi.fn((value: string) => ({
    uri: `inmemory://model/${++id}`,
    getValue: () => value,
    getLineCount: () => value.split('\n').length,
    setValue: (next: string) => (value = next),
    dispose: vi.fn(),
  }));
  type Model = ReturnType<typeof createModel>;
  const create = vi.fn((_container: HTMLElement, options: { model?: Model; value?: string }) => {
    let implicitModel = options.model ? undefined : createModel(options.value ?? '');
    let model = options.model ?? implicitModel!;
    const listeners = new Set<() => void>();
    return {
      getModel: () => model,
      setModel(next: Model) {
        implicitModel?.dispose();
        implicitModel = undefined;
        model = next;
        listeners.forEach((listener) => listener());
      },
      getValue: () => model.getValue(),
      setValue: (next: string) => model.setValue(next),
      getDomNode: () => null,
      getOption: (option: number) => (option === 1 ? { top: 0, bottom: 0 } : 20),
      onDidChangeModel(listener: () => void) {
        listeners.add(listener);
        return { dispose: () => listeners.delete(listener) };
      },
      onDidChangeModelContent: subscribe,
      onDidFocusEditorWidget: subscribe,
      onDidBlurEditorWidget: subscribe,
      onDidChangeConfiguration: subscribe,
      dispose: () => implicitModel?.dispose(),
    };
  });
  return { create, createModel, EditorOption: { padding: 1 }, onDidChangeMarkers: subscribe };
});
vi.mock('monaco-editor', () => ({ editor, languages: {} }));

it('disposes its own models and leaves host models untouched when switching values', async () => {
  const host = markRaw(editor.createModel('host content'));
  const view = mount(VMonacoEditor, {
    props: {
      modelValue: 'form value',
      language: 'plaintext',
      class: '',
      style: {},
      theme: 'light',
      variant: 'filled',
      disabled: false,
      readonly: false,
      focused: false,
      error: false,
      errorMessages: [],
      maxErrors: 1,
      label: 'Code',
      name: 'code',
      rules: [],
      validationValue: undefined,
      'onClick:prepend': undefined,
      'onClick:append': undefined,
      'onClick:clear': undefined,
      'onClick:appendInner': undefined,
      'onClick:prependInner': undefined,
      'onUpdate:modelValue': vi.fn(),
    },
    global: { plugins: [createVuetify()] },
  });
  const results = editor.create.mock.results;
  const created = results[results.length - 1];
  if (created.type !== 'return') throw new Error('Monaco failed to create the editor');
  const instance = created.value;
  const initial = instance.getModel();
  let replacement: ReturnType<typeof editor.createModel> | undefined;
  try {
    await view.setProps({
      modelValue: host as unknown as import('monaco-editor').editor.ITextModel,
    });
    expect(instance.getModel()).toBe(host);
    expect(initial.dispose).toHaveBeenCalledTimes(1);
    await view.setProps({ modelValue: 'replacement text' });
    const formModel = instance.getModel();
    replacement = formModel;
    expect(formModel).not.toBe(host);
    expect(host.getValue()).toBe('host content');
    expect(formModel.getValue()).toBe('replacement text');
    await view.setProps({ modelValue: 'another edit' });
    expect(instance.getModel()).toBe(formModel);
    expect(formModel.getValue()).toBe('another edit');
  } finally {
    view.unmount();
  }
  expect(replacement?.dispose).toHaveBeenCalledTimes(1);
  expect(host.dispose).not.toHaveBeenCalled();
});
