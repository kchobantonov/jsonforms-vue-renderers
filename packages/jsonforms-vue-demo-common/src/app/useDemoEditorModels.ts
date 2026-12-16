import {
  createUISchemaMatchTester,
  type JsonFormsProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { NOT_APPLICABLE, type JsonFormsUISchemaRegistryEntry } from '@jsonforms/core';
import type { StateProps } from '@jsonforms/examples';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import { reactive, ref, shallowReactive } from 'vue';
import type { DemoExample } from '../examples/definitions';
import { cloneDemoValue } from './clone';
import { createDemoDataSnapshot } from './demoDataSnapshot';
import { parseDemoEditorValue, type DemoEditorKind } from './editorValue';

type DemoState = Pick<
  JsonFormsProps,
  'schema' | 'uischema' | 'uischemas' | 'config' | 'data' | 'additionalErrors'
> &
  Pick<DemoExample, 'i18n'>;
type DemoExampleAction = NonNullable<DemoExample['actions']>[number];

const serialize = (value: unknown) => (value === undefined ? '' : JSON.stringify(value, null, 2));

export const demoEditorTabs: Array<{ key: DemoEditorKind; label: string }> = [
  { key: 'schema', label: 'Schema' },
  { key: 'uischema', label: 'UI Schema' },
  { key: 'uischemas', label: 'UI Schemas' },
  { key: 'i18n', label: 'Internationalization' },
  { key: 'config', label: 'Config' },
  { key: 'data', label: 'Data' },
];

function exampleEditorValues(example: DemoExample) {
  const { schema, uischema, uischemas = [], i18n, config, data } = example;
  return {
    schema,
    uischema,
    uischemas,
    i18n: i18n?.translations ?? {},
    config: config ?? {},
    data,
  };
}

const parseRegistry = (value: unknown): JsonFormsUISchemaRegistryEntry[] => {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => ({
    ...entry,
    tester:
      typeof entry.tester === 'string'
        ? Function('NOT_APPLICABLE', `return (${entry.tester})`)(NOT_APPLICABLE)
        : (entry.tester ?? createUISchemaMatchTester(entry.match) ?? (() => NOT_APPLICABLE)),
  }));
};

export function useDemoEditorModels() {
  const state = shallowReactive<DemoState>({ data: undefined });
  const errors = ref<NonNullable<JsonFormsChangeEvent['errors']>>([]);
  const models = reactive<Record<DemoEditorKind, string>>({
    schema: '',
    uischema: '',
    uischemas: '',
    i18n: '',
    config: '',
    data: '',
  });
  const originals = { ...models };
  const committed = createDemoDataSnapshot();

  function loadExample(example: DemoExample) {
    const { additionalErrors } = example as DemoExample & Pick<DemoState, 'additionalErrors'>;
    const source = exampleEditorValues(example);
    Object.assign(state, {
      schema: cloneDemoValue(source.schema),
      uischema: cloneDemoValue(source.uischema),
      uischemas: parseRegistry(cloneDemoValue(source.uischemas)),
      i18n: example.i18n,
      config: cloneDemoValue(source.config),
      data: cloneDemoValue(source.data),
      additionalErrors: cloneDemoValue(additionalErrors ?? []),
    });
    for (const { key } of demoEditorTabs) {
      models[key] = serialize(source[key]);
      originals[key] = models[key];
    }
    committed.remember(state.data);
    errors.value = [];
  }

  function setData(value: unknown) {
    committed.remember(value);
    state.data = value;
    models.data = serialize(value);
  }

  function onChange(event: JsonFormsChangeEvent) {
    errors.value = event.errors ?? [];
    if (committed.changed(event.data)) setData(event.data);
  }

  function applyModel(kind: DemoEditorKind) {
    const value = parseDemoEditorValue(kind, models[kind]);
    if (kind === 'uischemas') state.uischemas = parseRegistry(value);
    else if (kind === 'i18n') state.i18n = { translations: value };
    else {
      if (kind === 'data') committed.remember(value);
      state[kind] = value;
    }
  }

  function applyExampleAction(action: DemoExampleAction) {
    const next = action.apply(state as StateProps);
    if (next) {
      Object.assign(state, {
        ...next,
        uischemas: 'uischemas' in next ? parseRegistry(next.uischemas ?? []) : state.uischemas,
        additionalErrors:
          'additionalErrors' in next ? [...(next.additionalErrors ?? [])] : state.additionalErrors,
      });
    }
    if (committed.changed(state.data)) setData(state.data);
  }

  return {
    state,
    errors,
    models,
    originals,
    loadExample,
    setData,
    onChange,
    applyModel,
    applyExampleAction,
  };
}
