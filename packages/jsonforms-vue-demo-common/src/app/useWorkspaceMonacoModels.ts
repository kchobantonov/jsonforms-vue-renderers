import {
  useMonacoJsonSchema,
  type JsonFormsProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, nextTick, onScopeDispose, shallowRef, useId, watch, type ShallowRef } from 'vue';
import type { DemoEditorKind } from './editorValue';
import monaco from './monaco';
import { demoEditorTabs } from './useDemoEditorModels';

type Models = Record<DemoEditorKind, monaco.editor.ITextModel>;

interface EditorSource {
  schema?: JsonFormsProps['schema'];
  read: (kind: DemoEditorKind) => string;
  update: (kind: DemoEditorKind, value: string) => void;
}

function disposeModels(models: Models) {
  for (const model of Object.values(models)) model.dispose();
}

export function useWorkspaceMonacoModels(formKey: () => symbol, source: () => EditorSource) {
  const id = useId();
  let revision = 0;
  const models: ShallowRef<Models> = shallowRef(createModels());

  function createModels(): Models {
    const prefix = `/${id}/${++revision}`;
    return Object.fromEntries(
      demoEditorTabs.map(({ key }) => {
        const uri = monaco.Uri.from({
          scheme: 'inmemory',
          authority: 'jsonforms-workspace',
          path: `${prefix}/${key}.json`,
        });
        const model = monaco.editor.createModel(source().read(key), 'json', uri);
        model.onDidChangeContent(() => {
          if (models.value[key] !== model) return;
          const value = model.getValue();
          const editor = source();
          if (value !== editor.read(key)) editor.update(key, value);
        });
        return [key, model];
      }),
    ) as Models;
  }

  watch(formKey, () => {
    const previous = models.value;
    models.value = createModels();
    // Let the mounted editor widgets attach to their new models first.
    void nextTick(() => disposeModels(previous));
  });
  for (const { key } of demoEditorTabs) {
    watch(
      () => source().read(key),
      (value) => {
        const model = models.value[key];
        if (model.getValue() !== value) model.setValue(value);
      },
    );
  }
  onScopeDispose(() => disposeModels(models.value));
  useMonacoJsonSchema(
    () => monaco.languages.json.jsonDefaults,
    computed(() => models.value.data.uri.toString()),
    () => source().schema,
  );
  return models;
}
