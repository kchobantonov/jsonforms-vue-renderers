import { useTranslator } from '@jsonforms/vue';
import type * as Monaco from 'monaco-editor';
import { computed, shallowRef, watch } from 'vue';
import {
  useOwnedAdditionalErrors,
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { createMonacoDiagnosticReader } from './monacoDiagnosticReader';

export interface MonacoDiagnosticsTarget {
  path: string;
  skipJsonParseErrors: boolean;
  formValidatesJson: boolean;
}

export function resolveMonacoDiagnosticsTarget(
  control: {
    path: string;
    visible: boolean;
    uischema: { options?: Record<string, unknown> };
    config?: Record<string, unknown>;
  },
  convertsJson: boolean,
  formValidatesJson: boolean,
): MonacoDiagnosticsTarget | undefined {
  const local = control.uischema.options?.propagateErrors;
  const config = control.config?.jsonformsExtended as { propagateErrors?: unknown } | undefined;
  const enabled = typeof local === 'boolean' ? local : config?.propagateErrors === true;
  return enabled && control.visible
    ? { path: control.path, skipJsonParseErrors: convertsJson, formValidatesJson }
    : undefined;
}

function isValidJson(text: string) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

function observeDiagnostics(
  monaco: typeof Monaco,
  instance: Monaco.editor.IStandaloneCodeEditor,
  target: MonacoDiagnosticsTarget,
  publish: (result?: { language: string; count: number }) => void,
  reportFailure: (failed: boolean) => void,
  reportPending: (pending: boolean) => void,
) {
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let reader: ReturnType<typeof createMonacoDiagnosticReader> | undefined;
  let settings: Monaco.IDisposable | undefined;

  const clear = () => {
    generation += 1;
    clearTimeout(timer);
    publish();
    reportFailure(false);
    reportPending(false);
  };
  const schedule = () => {
    clear();
    const model = instance.getModel();
    const pending = reader;
    if (!model || !pending?.supported) return;
    const language = model.getLanguageId();
    if (
      language === 'json' &&
      (target.formValidatesJson || (target.skipJsonParseErrors && !isValidJson(model.getValue())))
    )
      return;
    const current = generation;
    reportPending(true);
    timer = setTimeout(() => {
      void pending.count(model).then(
        (count) => {
          if (generation !== current) return;
          publish({ language, count });
          reportPending(false);
        },
        () => {
          if (generation !== current) return;
          reportFailure(true);
          reportPending(false);
        },
      );
    }, 200);
  };
  const attach = () => {
    settings?.dispose();
    reader?.dispose();
    const language = instance.getModel()?.getLanguageId();
    reader = language ? createMonacoDiagnosticReader(monaco, language) : undefined;
    settings = reader?.onSettingsChange(schedule);
    schedule();
  };
  const subscriptions = [
    instance.onDidChangeModel(attach),
    instance.onDidChangeModelLanguage(attach),
    instance.onDidChangeModelContent(schedule),
  ];
  attach();
  return () => {
    clear();
    subscriptions.forEach((subscription) => subscription.dispose());
    settings?.dispose();
    reader?.dispose();
  };
}

export function useMonacoFormDiagnostics(
  target: () => MonacoDiagnosticsTarget | undefined,
  runtime: () => typeof Monaco | undefined,
  instance: () => Monaco.editor.IStandaloneCodeEditor | undefined,
) {
  const t = useTranslator(true);
  const result = shallowRef<{ language: string; count: number }>();
  const failure = shallowRef(false);
  const pending = shallowRef(false);
  const errors = computed(() => {
    const path = target()?.path;
    if (path === undefined || !result.value?.count) return [];
    const { language, count } = result.value;
    const key = count === 1 ? 'editor.languageError' : 'editor.languageErrors';
    const fallback = `Code contains ${count} ${count === 1 ? 'error' : 'errors'}. Review the marked locations in the editor.`;
    return [
      {
        instancePath: path
          ? '/' +
            path
              .split('.')
              .map((key) => key.replace(/~/g, '~0').replace(/\//g, '~1'))
              .join('/')
          : '',
        schemaPath: '',
        keyword: 'editor.language',
        params: { source: 'monaco', language, errorCount: count },
        message: (t?.value(key, fallback) ?? fallback).replace(/\{count\}/g, String(count)),
      },
    ];
  });
  const connected = useOwnedAdditionalErrors(errors, pending);
  watchUIDiagnostics(() => {
    if (target() && !connected.value) {
      return [
        presentationWarning(
          'monaco.errorStoreUnavailable',
          'Monaco error publication requires the form-owned error store.',
        ),
      ];
    }
    return failure.value
      ? [
          presentationWarning(
            'monaco.validationUnavailable',
            'Monaco language diagnostics could not be read.',
          ),
        ]
      : [];
  });
  watch(
    [
      () => target()?.path,
      () => target()?.skipJsonParseErrors,
      () => target()?.formValidatesJson,
      runtime,
      instance,
      connected,
    ],
    ([path, skip, formValidatesJson, monaco, editor, active], _, cleanup) => {
      if (path === undefined || !monaco || !editor || !active) return;
      cleanup(
        observeDiagnostics(
          monaco,
          editor,
          { path, skipJsonParseErrors: !!skip, formValidatesJson: !!formValidatesJson },
          (value) => (result.value = value),
          (failed) => (failure.value = failed),
          (value) => (pending.value = value),
        ),
      );
    },
    { immediate: true, flush: 'sync' },
  );
}
