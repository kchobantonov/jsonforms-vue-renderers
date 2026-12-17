// @vitest-environment jsdom
import { rankWith } from '@jsonforms/core';
import { JsonForms } from '@jsonforms/vue';
import { flushPromises, mount } from '@vue/test-utils';
import type * as Monaco from 'monaco-editor';
import { defineComponent, h, markRaw, ref } from 'vue';
import { expect, it, vi } from 'vitest';
import {
  resolveMonacoDiagnosticsTarget,
  useMonacoFormDiagnostics,
} from '../src/util/monacoFormDiagnostics';
import { createMonacoDiagnosticReader } from '../src/util/monacoDiagnosticReader';
import {
  provideAdditionalErrors,
  UIDiagnosticKey,
} from '@chobantonov/jsonforms-vue-renderer-common';

it.each(['typescript', 'javascript'] as const)(
  'obeys the host diagnostics settings for %s',
  async (language) => {
    const defaults = {
      modeConfiguration: { diagnostics: false },
      getDiagnosticsOptions: () => ({
        noSyntaxValidation: true,
        noSuggestionDiagnostics: true,
        diagnosticCodesToIgnore: [42],
      }),
    };
    const read = vi.fn(async () => [
      { category: 1, code: 17 },
      { category: 1, code: 42 },
      { category: 0, code: 18 },
    ]);
    const acquireWorker = vi.fn(async () => async () => ({ getSemanticDiagnostics: read }));
    const service = {
      javascriptDefaults: language === 'javascript' ? defaults : undefined,
      typescriptDefaults: language === 'typescript' ? defaults : undefined,
      getJavaScriptWorker: language === 'javascript' ? acquireWorker : undefined,
      getTypeScriptWorker: language === 'typescript' ? acquireWorker : undefined,
    };
    const runtime = { languages: { typescript: service } } as unknown as typeof Monaco;
    const uri = `file:///source.${language === 'javascript' ? 'js' : 'ts'}`;
    const model = { uri, getLanguageId: () => language } as unknown as Monaco.editor.ITextModel;
    const reader = createMonacoDiagnosticReader(runtime, language);
    expect(await reader?.count(model)).toBe(0);
    expect(acquireWorker).not.toHaveBeenCalled();

    defaults.modeConfiguration = { diagnostics: true };
    expect(await reader?.count(model)).toBe(1);
    expect(read).toHaveBeenCalledExactlyOnceWith(uri);
  },
);

it('opts in through namespaced config unless the control overrides it', () => {
  const control = {
    path: 'source',
    visible: true,
    uischema: {},
    config: { jsonformsExtended: { propagateErrors: true } },
  };
  expect(resolveMonacoDiagnosticsTarget(control, true, false)).toEqual({
    path: 'source',
    skipJsonParseErrors: true,
    formValidatesJson: false,
  });
  expect(resolveMonacoDiagnosticsTarget({ ...control, config: {} }, false, false)).toBeUndefined();
  expect(
    resolveMonacoDiagnosticsTarget({ ...control, visible: false }, false, false),
  ).toBeUndefined();
  expect(
    resolveMonacoDiagnosticsTarget(
      { ...control, uischema: { options: { propagateErrors: false } } },
      false,
      false,
    ),
  ).toBeUndefined();
});

it('reports that the form-owned error store is unavailable', () => {
  const report = vi.fn();
  const component = defineComponent({
    setup() {
      useMonacoFormDiagnostics(
        () => ({ path: 'source', skipJsonParseErrors: false, formValidatesJson: false }),
        () => undefined,
        () => undefined,
      );
      return () => null;
    },
  });
  const wrapper = mount(component, { global: { provide: { [UIDiagnosticKey]: report } } });
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({ code: 'monaco.errorStoreUnavailable' }),
  );
  wrapper.unmount();
});

it('ignores stale worker failures and invalidates the opted-in field until recovery or opt-out', async () => {
  const reads: { resolve(value: { severity: number }[]): void; reject(reason: Error): void }[] = [];
  const disposable = () => ({ dispose: vi.fn() });
  const state = ref({ errors: [] as string[], pending: false });
  let publishedPaths: string[] = [];
  const target = ref({ path: 'source', skipJsonParseErrors: false, formValidatesJson: false });
  const enabled = ref(true);
  const report = vi.fn();
  const worker = {
    ...disposable(),
    withSyncedResources: async () => ({
      doValidation: () => new Promise((resolve, reject) => reads.push({ resolve, reject })),
    }),
  };
  const createWebWorker = vi.fn(() => worker);
  let changeSettings = () => {};
  const jsonDefaults = {
    diagnosticsOptions: {},
    modeConfiguration: { diagnostics: true },
    onDidChange: (listener: () => void) => {
      changeSettings = listener;
      return disposable();
    },
  };
  const runtime = {
    editor: { createWebWorker },
    languages: { json: { jsonDefaults } },
  } as unknown as typeof Monaco;
  let edit = () => {};
  const instance = {
    getModel: () => ({ uri: 'file:///source.json', getLanguageId: () => 'json' }),
    onDidChangeModel: disposable,
    onDidChangeModelLanguage: disposable,
    onDidChangeModelContent: (listener: () => void) => {
      edit = listener;
      return disposable();
    },
  } as unknown as Monaco.editor.IStandaloneCodeEditor;
  const Editor = defineComponent(() => {
    useMonacoFormDiagnostics(
      () => (enabled.value ? target.value : undefined),
      () => runtime,
      () => instance,
    );
    return () => null;
  });
  const Host = defineComponent(() => {
    const hostError = {
      instancePath: '/source',
      schemaPath: '',
      keyword: 'server',
      params: {},
      message: 'Server feedback',
    };
    const { additionalErrors, pendingValidation, wrapMiddleware } = provideAdditionalErrors(() => [
      hostError,
    ]);
    const middleware = wrapMiddleware();
    const renderers = markRaw([{ tester: rankWith(1, () => true), renderer: Editor }]);
    return () => {
      publishedPaths = additionalErrors.value.map(({ instancePath }) => instancePath);
      state.value = {
        errors: additionalErrors.value.map(({ keyword }) => keyword),
        pending: pendingValidation.value,
      };
      return h(JsonForms, {
        data: { source: '{}' },
        schema: { type: 'object', properties: { source: { type: 'string' } } },
        uischema: { type: 'Control', scope: '#/properties/source' },
        renderers,
        middleware,
      });
    };
  });

  vi.useFakeTimers();
  const view = mount(Host, { global: { provide: { [UIDiagnosticKey]: report } } });
  try {
    await vi.advanceTimersByTimeAsync(200);
    edit();
    await vi.advanceTimersByTimeAsync(200);
    reads[0].reject(new Error('Old generation'));
    await flushPromises();
    expect(state.value).toEqual({ errors: ['server'], pending: true });
    expect(report).not.toHaveBeenCalled();

    reads[1].reject(new Error('Worker unavailable'));
    await flushPromises();
    expect(state.value).toEqual({
      errors: ['server', 'editor.validationUnavailable'],
      pending: false,
    });
    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ code: 'monaco.validationUnavailable' }),
    );
    expect(worker.dispose).toHaveBeenCalledOnce();

    edit();
    await vi.advanceTimersByTimeAsync(200);
    expect(createWebWorker).toHaveBeenCalledTimes(2);
    reads[2].resolve([]);
    await flushPromises();
    expect(state.value).toEqual({ errors: ['server'], pending: false });

    jsonDefaults.modeConfiguration.diagnostics = false;
    changeSettings();
    edit();
    await flushPromises();
    expect(state.value).toEqual({ errors: ['server'], pending: false });
    await vi.advanceTimersByTimeAsync(200);
    expect(reads).toHaveLength(3);

    jsonDefaults.modeConfiguration.diagnostics = true;
    changeSettings();
    edit();
    await vi.advanceTimersByTimeAsync(200);
    target.value = { ...target.value, path: 'rows.1.source' };
    await vi.advanceTimersByTimeAsync(200);
    reads[3].reject(new Error('Worker unavailable at previous path'));
    await flushPromises();
    expect(state.value).toEqual({ errors: ['server'], pending: true });
    expect(report).toHaveBeenCalledTimes(1);

    reads[4].resolve([{ severity: 1 }]);
    await flushPromises();
    expect(state.value).toEqual({ errors: ['server', 'editor.language'], pending: false });
    expect(publishedPaths).toEqual(['/source', '/rows/1/source']);

    enabled.value = false;
    await flushPromises();
    expect(state.value).toEqual({ errors: ['server'], pending: false });
  } finally {
    view.unmount();
    vi.useRealTimers();
  }
});
