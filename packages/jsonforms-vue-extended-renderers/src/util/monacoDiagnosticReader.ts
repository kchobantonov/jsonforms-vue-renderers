import type * as Monaco from 'monaco-editor';

type Diagnostic = { severity?: number };
type ValidationWorker = { doValidation(uri: string): Promise<Diagnostic[]> };

async function countTypeScriptErrors(monaco: typeof Monaco, model: Monaco.editor.ITextModel) {
  const service = monaco.languages.typescript;
  const js = model.getLanguageId() === 'javascript';
  const defaults = js ? service.javascriptDefaults : service.typescriptDefaults;
  const factory = await (js ? service.getJavaScriptWorker() : service.getTypeScriptWorker());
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

/** Query the worker for the current model generation instead of republishing stale markers. */
export function createMonacoDiagnosticReader(monaco: typeof Monaco, language: string) {
  const jsonDefaults = language === 'json' ? monaco.languages.json.jsonDefaults : undefined;
  const cssDefaults = cssValidationDefaults(monaco.languages, language);
  const defaults = jsonDefaults ?? cssDefaults;
  let worker: Monaco.editor.MonacoWebWorker<ValidationWorker> | undefined;
  const reset = () => {
    worker?.dispose();
    worker = undefined;
  };
  const isTypeScript = language === 'typescript' || language === 'javascript';
  const settings = isTypeScript ? monaco.languages.typescript : undefined;
  const typeScriptDefaults =
    language === 'javascript' ? settings?.javascriptDefaults : settings?.typescriptDefaults;
  return {
    supported: isTypeScript || !!defaults,
    onSettingsChange(listener: () => void) {
      return (defaults ?? typeScriptDefaults)?.onDidChange(() => {
        reset();
        listener();
      });
    },
    async count(model: Monaco.editor.ITextModel): Promise<number> {
      if (isTypeScript) return countTypeScriptErrors(monaco, model);
      if (!defaults) return 0;
      if (jsonDefaults?.diagnosticsOptions.validate === false) return 0;
      if (defaults.modeConfiguration.diagnostics === false) return 0;
      worker ??= monaco.editor.createWebWorker<ValidationWorker>({
        moduleId: jsonDefaults ? 'vs/language/json/jsonWorker' : 'vs/language/css/cssWorker',
        label: language,
        createData: jsonDefaults
          ? {
              languageId: language,
              languageSettings: jsonDefaults.diagnosticsOptions,
              enableSchemaRequest: jsonDefaults.diagnosticsOptions.enableSchemaRequest,
            }
          : { languageId: language, options: cssDefaults?.options },
      });
      const proxy = await worker.withSyncedResources([model.uri]);
      return (await proxy.doValidation(model.uri.toString())).filter(
        ({ severity }) => severity === 1,
      ).length;
    },
    dispose: reset,
  };
}
