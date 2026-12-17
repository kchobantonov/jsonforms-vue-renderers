import type { JsonSchema } from '@jsonforms/core';
import type { languages } from 'monaco-editor';
import { watch, type Ref } from 'vue';

type JsonDefaults = Pick<
  typeof languages.json.jsonDefaults,
  'diagnosticsOptions' | 'setDiagnosticsOptions'
>;

/** Keep unrelated schema associations intact, even when several editors are mounted. */
export function useMonacoJsonSchema(
  defaults: () => JsonDefaults | undefined,
  modelUri: Readonly<Ref<string | undefined>>,
  schema: () => JsonSchema | undefined,
) {
  watch(
    [defaults, modelUri, schema],
    ([service, resource, value], _, cleanup) => {
      if (!service || !resource || value === undefined) return;

      const uri = `${resource}.form-schema.json`;
      const options = service.diagnosticsOptions;
      const schemas = [...(options.schemas ?? []), { uri, fileMatch: [resource], schema: value }];
      service.setDiagnosticsOptions({ ...options, schemas });
      cleanup(() => {
        const current = service.diagnosticsOptions;
        service.setDiagnosticsOptions({
          ...current,
          schemas: (current.schemas ?? []).filter((entry) => entry.uri !== uri),
        });
      });
    },
    { immediate: true },
  );
}
