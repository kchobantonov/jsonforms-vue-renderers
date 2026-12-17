import { flushPromises, mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { expect, it, vi } from 'vitest';
import { markRaw, nextTick } from 'vue';
import VMonacoEditor from '../src/components/VMonacoEditor/VMonacoEditor.vue';
import type { MonacoEditorProps } from '../src/components/VMonacoEditor/types';

vi.mock('../src/util/monaco-setup', () => ({}));
vi.mock('monaco-editor/esm/vs/editor/common/languages.js', () => ({ TokenizationRegistry: {} }));
const editor = vi.hoisted(() => {
  let id = 0;
  const runAction = vi.fn();
  const subscribe = () => ({ dispose: vi.fn() });
  const createModel = vi.fn((value: string) => {
    const listeners = new Set<() => void>();
    return {
      uri: `inmemory://model/${++id}`,
      getValue: () => value,
      getValueLength: () => value.length,
      getLineCount: () => value.split('\n').length,
      setValue(next: string) {
        value = next;
        listeners.forEach((listener) => listener());
      },
      onDidChangeContent(listener: () => void) {
        listeners.add(listener);
        return { dispose: () => listeners.delete(listener) };
      },
      dispose: vi.fn(),
    };
  });
  type Model = ReturnType<typeof createModel>;
  const create = vi.fn((_container: HTMLElement, options: { model?: Model; value?: string }) => {
    let implicitModel = options.model ? undefined : createModel(options.value ?? '');
    let model = options.model ?? implicitModel!;
    const listeners = new Set<() => void>();
    const contentListeners = new Set<() => void>();
    const notifyContent = () => contentListeners.forEach((listener) => listener());
    let contentSubscription = model.onDidChangeContent(notifyContent);
    return {
      getModel: () => model,
      setModel(next: Model) {
        contentSubscription.dispose();
        implicitModel?.dispose();
        implicitModel = undefined;
        model = next;
        contentSubscription = model.onDidChangeContent(notifyContent);
        listeners.forEach((listener) => listener());
      },
      getValue: () => model.getValue(),
      setValue: (next: string) => model.setValue(next),
      saveViewState: () => null,
      getDomNode: () => null,
      getAction: () => ({ isSupported: () => true, run: runAction }),
      getRawOptions: () => ({}),
      getOption: (option: number) => (option === 1 ? { top: 0, bottom: 0 } : 20),
      onDidChangeModel(listener: () => void) {
        listeners.add(listener);
        return { dispose: () => listeners.delete(listener) };
      },
      onDidChangeModelContent(listener: () => void) {
        contentListeners.add(listener);
        return { dispose: () => contentListeners.delete(listener) };
      },
      onDidFocusEditorWidget: subscribe,
      onDidBlurEditorWidget: subscribe,
      onDidChangeConfiguration: subscribe,
      dispose() {
        contentSubscription.dispose();
        implicitModel?.dispose();
      },
    };
  });
  return {
    create,
    createModel,
    runAction,
    EditorOption: { padding: 1 },
    onDidChangeMarkers: subscribe,
  };
});
vi.mock('monaco-editor', () => ({ editor, languages: {} }));

const editorProps: MonacoEditorProps = {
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
  counter: 10,
  persistentCounter: true,
  name: 'code',
  rules: [],
  validationValue: undefined,
  'onClick:prepend': undefined,
  'onClick:append': undefined,
  'onClick:clear': undefined,
  'onClick:appendInner': undefined,
  'onClick:prependInner': undefined,
  'onUpdate:modelValue': vi.fn(),
};

it('tracks the active model in its counter and only disposes editor-owned models', async () => {
  const host = markRaw(editor.createModel('host content'));
  const view = mount(VMonacoEditor, {
    props: editorProps,
    global: { plugins: [createVuetify()] },
  });
  const results = editor.create.mock.results;
  const created = results[results.length - 1];
  if (created.type !== 'return') throw new Error('Monaco failed to create the editor');
  const instance = created.value;
  const initial = instance.getModel();
  const counter = () => view.get('.v-counter').text();
  let replacement: ReturnType<typeof editor.createModel> | undefined;
  try {
    expect(counter()).toBe('10 / 10');
    await view.setProps({
      modelValue: host as unknown as import('monaco-editor').editor.ITextModel,
    });
    expect(instance.getModel()).toBe(host);
    expect(initial.dispose).toHaveBeenCalledTimes(1);
    expect(counter()).toBe('12 / 10');
    expect(view.get('.v-counter').classes()).toContain('text-error');
    host.setValue('updated content');
    await nextTick();
    expect(counter()).toBe('15 / 10');
    await view.setProps({ counterValue: (value: string) => value.split(/\s+/).length });
    expect(counter()).toBe('2 / 10');
    host.setValue('one two   three');
    await nextTick();
    expect(counter()).toBe('3 / 10');
    host.setValue('host content');
    await nextTick();
    await view.setProps({ modelValue: 'replacement text' });
    const formModel = instance.getModel();
    replacement = formModel;
    expect(formModel).not.toBe(host);
    expect(host.getValue()).toBe('host content');
    expect(formModel.getValue()).toBe('replacement text');
    expect(counter()).toBe('2 / 10');
    await view.setProps({ modelValue: 'another edit' });
    expect(instance.getModel()).toBe(formModel);
    expect(formModel.getValue()).toBe('another edit');
  } finally {
    view.unmount();
  }
  expect(replacement?.dispose).toHaveBeenCalledTimes(1);
  expect(host.dispose).not.toHaveBeenCalled();
});

it.each(['owned', 'host'])('announces construction failure for the %s model', async (ownership) => {
  const errorHandler = vi.fn();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const host = markRaw(editor.createModel('host content'));
  const modelValue =
    ownership === 'host'
      ? (host as unknown as import('monaco-editor').editor.ITextModel)
      : 'keep the form value';
  editor.create.mockImplementationOnce(() => {
    throw new Error('Editor construction failed');
  });
  const view = mount(VMonacoEditor, {
    props: { ...editorProps, modelValue, clearable: true },
    global: {
      plugins: [createVuetify()],
      config: { errorHandler },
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
  const attempted = editor.create.mock.lastCall?.[1].model;
  try {
    await nextTick();
    expect(errorHandler).not.toHaveBeenCalled();
    expect(view.get('.v-alert[role="alert"]').text()).toContain('Редакторът не е зареден');
    expect(view.find('.v-field__clearable').exists()).toBe(false);
    expect(view.emitted('update:modelValue')).toBeUndefined();
    if (ownership === 'owned') expect(attempted?.dispose).toHaveBeenCalledTimes(1);
  } finally {
    view.unmount();
    warn.mockRestore();
  }
  if (ownership === 'owned') expect(attempted?.dispose).toHaveBeenCalledTimes(1);
  expect(host.dispose).not.toHaveBeenCalled();
});

it('reports a failed initialization action as an editor operation error', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  editor.runAction.mockRejectedValueOnce(new Error('Action failed'));
  const view = mount(VMonacoEditor, {
    props: { ...editorProps, initActions: ['fail'] },
    global: { plugins: [createVuetify()] },
  });
  try {
    await flushPromises();
    expect(view.get('[role="alert"]').text()).toContain(
      'The code editor could not complete an operation.',
    );
    expect(view.emitted('update:modelValue')).toBeUndefined();
  } finally {
    view.unmount();
    warn.mockRestore();
  }
});
