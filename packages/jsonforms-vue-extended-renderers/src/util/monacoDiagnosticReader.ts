import type * as Monaco from 'monaco-editor';

type Diagnostic = { severity?: number };
type ValidationWorker = { doValidation(uri: string): Promise<Diagnostic[]> };

interface DiagnosticReader {
  enabled(): boolean;
  onSettingsChange(listener: () => void): Monaco.IDisposable;
  count(model: Monaco.editor.ITextModel): Promise<number>;
  dispose(): void;
}

async function countTypeScriptErrors(
  model: Monaco.editor.ITextModel,
  defaults: Monaco.languages.typescript.LanguageServiceDefaults,
  getWorker: typeof Monaco.languages.typescript.getTypeScriptWorker,
) {
  const factory = await getWorker();
  const worker = await factory(model.uri);
  const uri = model.uri.toString();
  const options = defaults.getDiagnosticsOptions();
  const diagnostics = await Promise.all([
    options.noSyntaxValidation ? [] : worker.getSyntacticDiagnostics(uri),
    options.noSemanticValidation ? [] : worker.getSemanticDiagnostics(uri),
    options.noSuggestionDiagnostics ? [] : worker.getSuggestionDiagnostics(uri),
  ]);
  return diagnostics
    .flat()
    .filter(
      ({ category, code }) => category === 1 && !options.diagnosticCodesToIgnore?.includes(code),
    ).length;
}

function createTypeScriptReader(monaco: typeof Monaco, language: string): DiagnosticReader {
  const service = monaco.languages.typescript;
  const js = language === 'javascript';
  const defaults = js ? service.javascriptDefaults : service.typescriptDefaults;
  const enabled = () => defaults.modeConfiguration.diagnostics === true;
  const getWorker = () => (js ? service.getJavaScriptWorker() : service.getTypeScriptWorker());
  return {
    enabled,
    onSettingsChange: (listener) => defaults.onDidChange(listener),
    count: (model) =>
      enabled() ? countTypeScriptErrors(model, defaults, getWorker) : Promise.resolve(0),
    dispose() {},
  };
}

function cssValidationDefaults({ css }: typeof Monaco.languages, language: string) {
  switch (language) {
    case 'css':
      return css.cssDefaults;
    case 'scss':
      return css.scssDefaults;
    case 'less':
      return css.lessDefaults;
    default:
      return undefined;
  }
}

function createWorkerReader(
  monaco: typeof Monaco,
  defaults: Pick<DiagnosticReader, 'enabled' | 'onSettingsChange'>,
  options: () => Monaco.editor.IWebWorkerOptions,
): DiagnosticReader {
  let worker: Monaco.editor.MonacoWebWorker<ValidationWorker> | undefined;
  const reset = () => {
    worker?.dispose();
    worker = undefined;
  };
  return {
    enabled: defaults.enabled,
    onSettingsChange(listener: () => void) {
      return defaults.onSettingsChange(() => {
        reset();
        listener();
      });
    },
    async count(model: Monaco.editor.ITextModel): Promise<number> {
      if (!defaults.enabled()) return 0;
      worker ??= monaco.editor.createWebWorker<ValidationWorker>(options());
      const proxy = await worker.withSyncedResources([model.uri]);
      return (await proxy.doValidation(model.uri.toString())).filter(
        ({ severity }) => severity === 1,
      ).length;
    },
    dispose: reset,
  };
}

/** Query the worker for the current model generation instead of republishing stale markers. */
export function createMonacoDiagnosticReader(
  monaco: typeof Monaco,
  language: string,
): DiagnosticReader | undefined {
  if (language === 'typescript' || language === 'javascript') {
    return createTypeScriptReader(monaco, language);
  }
  if (language === 'json') {
    const defaults = monaco.languages.json.jsonDefaults;
    return createWorkerReader(
      monaco,
      {
        enabled: () =>
          defaults.modeConfiguration.diagnostics !== false &&
          defaults.diagnosticsOptions.validate !== false,
        onSettingsChange: (listener) => defaults.onDidChange(listener),
      },
      () => ({
        moduleId: 'vs/language/json/jsonWorker',
        label: language,
        createData: {
          languageId: language,
          languageSettings: defaults.diagnosticsOptions,
          enableSchemaRequest: defaults.diagnosticsOptions.enableSchemaRequest,
        },
      }),
    );
  }
  const defaults = cssValidationDefaults(monaco.languages, language);
  if (!defaults) return;
  return createWorkerReader(
    monaco,
    {
      enabled: () => defaults.modeConfiguration.diagnostics !== false,
      onSettingsChange: (listener) => defaults.onDidChange(listener),
    },
    () => ({
      moduleId: 'vs/language/css/cssWorker',
      label: language,
      createData: { languageId: language, options: defaults.options },
    }),
  );
}
