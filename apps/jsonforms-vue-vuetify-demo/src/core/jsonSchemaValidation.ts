import { useMonacoJsonSchema } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonSchema } from '@jsonforms/core';
import type { languages } from 'monaco-editor';
import { onScopeDispose, type Ref } from 'vue';
import { jsonSchemaDraft7, ruleSchema, uiSchema } from './jsonschema';
import monaco from './monaco';

type ModelUri = Readonly<Ref<string | undefined>>;
type Association = NonNullable<languages.json.DiagnosticsOptions['schemas']>[number];
const defaults = () => monaco.languages.json.jsonDefaults;
let workspaceCount = 0;
let ownedDependencies: Association[] = [];

function updateSchemas(schemas: Association[]) {
  const service = defaults();
  service.setDiagnosticsOptions({ ...service.diagnosticsOptions, schemas });
}

function retainSchemaDependencies() {
  if (++workspaceCount === 1) {
    const schemas = defaults().diagnosticsOptions.schemas ?? [];
    ownedDependencies = [jsonSchemaDraft7, ruleSchema].filter(
      ({ uri }) => !schemas.some((entry) => entry.uri === uri),
    );
    if (ownedDependencies.length) updateSchemas([...schemas, ...ownedDependencies]);
  }
  onScopeDispose(() => {
    if (--workspaceCount || !ownedDependencies.length) return;
    const schemas = defaults().diagnosticsOptions.schemas ?? [];
    updateSchemas(schemas.filter((entry) => !ownedDependencies.includes(entry)));
    ownedDependencies = [];
  });
}

export function useWorkspaceSchemaValidation(
  models: { schema: ModelUri; uischema: ModelUri; data: ModelUri },
  dataSchema: () => JsonSchema | undefined,
) {
  retainSchemaDependencies();
  useMonacoJsonSchema(defaults, models.schema, () => jsonSchemaDraft7.schema);
  useMonacoJsonSchema(defaults, models.uischema, () => uiSchema.schema);
  useMonacoJsonSchema(defaults, models.data, dataSchema);
}
