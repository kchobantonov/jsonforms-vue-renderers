<script setup lang="ts">
import type { ExampleDescription, ExampleInputDescription } from '@/core/types';
import {
  createDemoDataSnapshot,
  createTranslator,
  demoEditorTabs,
  type DemoEditorKind,
  type DemoActionEvent,
  downloadEmbeddedFormDocument,
  parseDemoEditorValue,
  resolveRendererConfig,
  useDemoEditorTabs,
  useVisibleDemoTab,
  useDemoServerErrors,
  useDemoSubmitFeedback,
  useDemoValidation,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  FormContextKey,
  parseAndTransformUISchemaRegistryEntries,
  TemplateComponentsKey,
  type ActionEvent,
  type JsonFormsProps,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import { defaultStyles, mergeStyles } from '@jsonforms/vue-vuetify';
import cloneDeep from 'lodash/cloneDeep';
import {
  computed,
  inject,
  markRaw,
  onBeforeMount,
  onUnmounted,
  provide,
  ref,
  shallowReactive,
  shallowRef,
  toRefs,
  watch,
  type InjectionKey,
  type ShallowRef,
} from 'vue';
import { useTheme, type VuetifyOptions } from 'vuetify';
import MonacoEditor from '../components/MonacoEditor.vue';
import ExampleEditorPanel from '../components/ExampleEditorPanel.vue';
import ExampleDemoTab from '../components/ExampleDemoTab.vue';
import ExampleForm from '../components/ExampleForm.vue';
import SubmitFeedbackDialog from '../components/SubmitFeedbackDialog.vue';
import ExampleWorkspaceSplit from '../components/ExampleWorkspaceSplit.vue';
import {
  configureDataValidation,
  configureJsonSchemaValidation,
  configureUISchemaValidation,
  getMonacoModelForUri,
} from '../core/jsonSchemaValidation';
import monaco, { type MonacoApi } from '../core/monaco';
import { useAppStore } from '../store';

import {
  vuetifyRenderersWithExtensions,
  vuetifyExtendedCells,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';

import { themes } from '@/plugins/themes';

const props = defineProps<{
  example: ExampleDescription;
}>();

const appStore = useAppStore();
const theme = useTheme();
const { submitFeedback, showSubmitFeedback, closeSubmitFeedback } = useDemoSubmitFeedback(
  () => props.example.name,
);
const submitTitle = computed(() => (appStore.jsonforms.locale === 'bg' ? 'Изпращане' : 'Submit'));
const { layout, activeTab } = toRefs(appStore);
const visibleTabs = useDemoEditorTabs(layout, activeTab);
const visibleTab = useVisibleDemoTab(activeTab, () => appStore.formOnly);
const showData = computed(() => !appStore.formOnly && layout.value === 'demo-and-data');
// Initialize the custom element with a complete example when the schema and data change together.
const formHostKey = computed(() => Symbol(props.example.name));

const myStyles = mergeStyles(defaultStyles, {
  control: { root: 'my-control' },
});

provide('styles', myStyles);

const { validation, onValidityChange } = useDemoValidation();
const snackbar = ref(false);
const snackbarText = ref('');
const snackbarTimeout = ref(3000);

const schemaModel = shallowRef<monaco.editor.ITextModel | undefined>(undefined);
const uischemaModel = shallowRef<monaco.editor.ITextModel | undefined>(undefined);
const uischemasModel = shallowRef<monaco.editor.ITextModel | undefined>(undefined);
const dataModel = shallowRef<monaco.editor.ITextModel | undefined>(undefined);
const i18nModel = shallowRef<monaco.editor.ITextModel | undefined>(undefined);
const configModel = shallowRef<monaco.editor.ITextModel | undefined>(undefined);

const models = {
  schema: schemaModel,
  uischema: uischemaModel,
  uischemas: uischemasModel,
  data: dataModel,
  i18n: i18nModel,
  config: configModel,
};
const modelRefs = Object.values(models);

watch(
  modelRefs,
  (current, previous) => {
    for (const model of previous) {
      if (model && !current.includes(model)) model.dispose();
    }
  },
  { flush: 'post' },
);

onUnmounted(() => {
  for (const model of modelRefs) model.value?.dispose();
});

const exportForm = () => {
  downloadEmbeddedFormDocument(props.example.name, (part) => models[part].value?.getValue());
};

provide(TemplateComponentsKey, { MonacoEditor });
provide(
  FormContextKey,
  ref({
    appStore: appStore,
    getMonacoDataModel: () => dataModel.value,
  }),
);

const initialState = (exampleProp: ExampleDescription): JsonFormsProps => {
  const example = cloneDeep(exampleProp);

  return {
    data: example.input.data,
    schema: example.input.schema,
    uischema: example.input.uischema,
    renderers: markRaw(vuetifyRenderersWithExtensions),
    cells: markRaw([...vuetifyExtendedCells]),
    config: example.input.config,
    readonly: appStore.jsonforms.readonly,
    uischemas: example.input.uischemas
      ? parseAndTransformUISchemaRegistryEntries(example.input.uischemas)
      : undefined,
    validationMode: appStore.jsonforms.validationMode,
    i18n: {
      locale: appStore.jsonforms.locale,
      translate: createTranslator(appStore.jsonforms.locale, example.input.i18n),
      translations: example.input.i18n,
    },
    additionalErrors: undefined,
    middleware: undefined,
  };
};

const state = shallowReactive<JsonFormsProps>(initialState(props.example));
const committed = createDemoDataSnapshot(state.data);
const effectiveConfig = computed(() =>
  resolveRendererConfig(state.config, appStore.jsonforms.configOverrides),
);
const { serverErrors, handleServerAction } = useDemoServerErrors({
  example: () => props.example.name,
  data: () => state.data,
  translate: () => state.i18n?.translate,
});
const additionalErrors = computed(() => [...(state.additionalErrors ?? []), ...serverErrors.value]);
const formState = computed(() => ({
  ...state,
  config: effectiveConfig.value,
  additionalErrors: additionalErrors.value,
}));
defineExpose({ exportForm, effectiveConfig });

function syncDataModel(data: unknown) {
  if (!committed.changed(data)) return;
  committed.remember(data);
  dataModel.value = getMonacoModelForUri(
    monaco.Uri.parse(modelPath(props.example.name, 'data')),
    data !== undefined ? JSON.stringify(data, null, 2) : '',
  );
}

watch(() => state.data, syncDataModel);

const onChange = (event: JsonFormsChangeEvent): void => {
  state.data = event.data;
  syncDataModel(event.data);
};

const onHandleAction = (event: ActionEvent): void => {
  if (handleServerAction(event)) return;
  (event as DemoActionEvent).showSubmitFeedback = showSubmitFeedback;
  event.context.appStore = appStore;
  event.context.setDemoLocale = (locale: string) => {
    appStore.jsonforms.locale = locale;
  };
  event.context.toggleDemoMode = () => {
    appStore.dark = !(appStore.dark ?? theme.current.value.dark);
  };
  props.example.input.onHandleAction?.(event);
};

const saveMonacoSchema = () => {
  saveMonacoModel(
    schemaModel,
    (modelValue) => {
      const schema = parseDemoEditorValue('schema', modelValue);
      configureExampleDataValidation(props.example.name, schema);
      state.schema = schema;
    },
    'New schema applied',
  );
};

const configureExampleDataValidation = (name: string, schema: JsonFormsProps['schema']) =>
  configureDataValidation(
    monaco,
    `inmemory://${modelPath(name, 'schema')}`,
    modelPath(name, 'data'),
    cloneDeep(schema),
  );

const saveMonacoUiSchema = () => {
  saveMonacoModel(
    uischemaModel,
    (modelValue) => {
      state.uischema = parseDemoEditorValue('uischema', modelValue);
    },
    'New UI schema applied',
  );
};

const saveMonacoUiSchemas = () => {
  saveMonacoModel(
    uischemasModel,
    (modelValue) => {
      const registry = parseDemoEditorValue('uischemas', modelValue);
      state.uischemas =
        registry === undefined ? undefined : parseAndTransformUISchemaRegistryEntries(registry);
    },
    'New UI schemas applied',
  );
};

const saveMonacoData = () => {
  saveMonacoModel(
    dataModel,
    (modelValue) => {
      const data = parseDemoEditorValue('data', modelValue);
      committed.remember(data);
      state.data = data;
    },
    'New data applied',
  );
};

const saveMonacoI18N = () => {
  saveMonacoModel(
    i18nModel,
    (modelValue) => {
      const translations = parseDemoEditorValue('i18n', modelValue) ?? {};
      state.i18n = {
        locale: appStore.jsonforms.locale,
        translate: createTranslator(appStore.jsonforms.locale, translations),
        translations,
      };
    },
    'New i18n applied',
  );
};

const saveMonacoConfig = () => {
  saveMonacoModel(
    configModel,
    (modelValue) => {
      state.config = parseDemoEditorValue('config', modelValue) ?? {};
    },
    'New config applied',
  );
};

const saveMonacoModel = (
  model: ShallowRef<monaco.editor.ITextModel | undefined>,
  apply: (value: string) => void,
  successToast: string,
) => {
  if (model.value) {
    const modelValue = model.value.getValue();

    try {
      apply(modelValue);
      toast(successToast);
    } catch (error) {
      toast(`Error: ${error}`);
    }
  }
};

const registerValidations = (editor: MonacoApi) => {
  configureJsonSchemaValidation(editor, ['*.schema.json']);
  configureUISchemaValidation(editor, ['*.uischema.json']);
  for (const example of appStore.examples) {
    const schema = example.input.schema;
    if (schema !== undefined) {
      configureDataValidation(
        editor,
        `inmemory://${modelPath(example.name, 'schema')}`,
        modelPath(example.name, 'data'),
        typeof schema === 'object' ? { ...schema, title: example.label } : schema,
      );
    }
  }
};

const modelPath = (name: string, kind: DemoEditorKind) => `${name}.${kind}.json`;

function loadOriginalModel(example: ExampleDescription, kind: DemoEditorKind) {
  const source =
    kind === 'uischemas'
      ? example.input.uischemas?.map((item) => ({ ...item, tester: item.tester?.toString() }))
      : example.input[kind];
  models[kind].value = getMonacoModelForUri(
    monaco.Uri.parse(modelPath(example.name, kind)),
    JSON.stringify(source, null, 2),
  );
}

function updateMonacoModels(example: ExampleDescription) {
  configureExampleDataValidation(example.name, example.input.schema);
  for (const { key } of demoEditorTabs) loadOriginalModel(example, key);
}

function reloadModel(tab: { key: DemoEditorKind; label: string }) {
  loadOriginalModel(props.example, tab.key);
  toast(`Original example ${tab.label} loaded. Apply it to take effect.`);
}

const toast = (message: string): void => {
  snackbar.value = true;
  snackbarText.value = message;
};

onBeforeMount(() => {
  updateMonacoModels(props.example);
});

watch(
  () => props.example,
  (value) => {
    updateMonacoModels(props.example);
    // reset state when example changes
    const next = initialState(value);
    committed.remember(next.data);
    Object.assign(state, next);
  },
);

watch(
  [
    () => appStore.jsonforms.readonly,
    () => appStore.jsonforms.validationMode,
    () => appStore.jsonforms.locale,
  ],
  ([readonly, validationMode, locale]) => {
    Object.assign(state, {
      readonly,
      validationMode,
      i18n: {
        locale,
        translate: createTranslator(locale, state.i18n?.translations),
        translations: state.i18n?.translations,
      },
    });
  },
);

type Action = NonNullable<ExampleInputDescription['actions']>[number];

const handleAction = (action: Action) => {
  if (action) {
    const newState = action.apply(state);
    if (newState) {
      if (newState.renderers) {
        newState.renderers = markRaw(newState.renderers);
      }
      Object.assign(state, newState);
    }
    syncDataModel(state.data);
  }
};

const IconSymbol: InjectionKey<VuetifyOptions['icons']> = Symbol.for('vuetify:icons');

const vuetifyIcons = inject(IconSymbol);

const fieldComponents = [
  'VField',
  'VTextField',
  'VCombobox',
  'VSelect',
  'VAutocomplete',
  'VTextarea',
  'VMonacoEditor',
  'VNumberInput',
  'VDateInput',
];
const fieldDefaults = computed(() =>
  appStore.variant
    ? Object.fromEntries(
        fieldComponents.map((component) => [component, { variant: appStore.variant }]),
      )
    : {},
);

const vuetifyOptions = computed(() => {
  return {
    defaults: { VCheckbox: { color: 'primary' }, ...fieldDefaults.value },
    blueprint: appStore.blueprint,
    icons: {
      defaultSet: vuetifyIcons?.defaultSet,
    },
    theme: {
      defaultTheme: appStore.theme,
      themes: themes,
    },
  } as Partial<VuetifyOptions>;
});

const vuetifyConfig = computed<VuetifyConfig>(() => ({
  theme: theme.name.value,
  rtl: appStore.rtl,
  defaults: fieldDefaults.value,
}));

const wrapperProps = computed(() => ({
  data: state.data,
  schema: state.schema,
  uischema: state.uischema,
  uischemas: state.uischemas,
  additionalErrors: additionalErrors.value,
  config: effectiveConfig.value,
  validationMode: state.validationMode,
  readonly: state.readonly,
  locale: state.i18n?.locale ?? 'en',
  rtl: appStore.rtl,
  dark: appStore.dark,
  translations: state.i18n?.translations,
  vuetifyOptions: vuetifyOptions.value,
}));
const applyEditor = {
  schema: saveMonacoSchema,
  uischema: saveMonacoUiSchema,
  uischemas: saveMonacoUiSchemas,
  i18n: saveMonacoI18N,
  config: saveMonacoConfig,
  data: saveMonacoData,
};
</script>

<template>
  <div>
    <v-container fluid class="demo">
      <v-card style="overflow: visible">
        <v-card-title v-if="!appStore.formOnly" tag="h1">{{ example.label }}</v-card-title>
        <v-card-text v-show="!appStore.formOnly">
          <v-tabs v-model="visibleTab" aria-label="Example workspace">
            <ExampleDemoTab :show-data="showData" :validation="validation" />
            <v-spacer expand />
            <v-tab v-for="tab in visibleTabs" :key="tab.key" :value="tab.key">
              {{ tab.label }}
            </v-tab>
          </v-tabs>
        </v-card-text>
        <v-window v-model="visibleTab" style="overflow: visible">
          <v-window-item value="demo" eager>
            <v-card style="overflow: visible">
              <v-card-title v-if="!appStore.formOnly">
                <v-toolbar flat>
                  <v-toolbar-title tag="h2">JSON Forms</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-toolbar-items v-if="example.input.actions">
                    <v-btn
                      v-for="(action, index) in example.input.actions"
                      :key="index"
                      @click="() => handleAction(action)"
                      >{{ action.label }}</v-btn
                    >
                  </v-toolbar-items>
                </v-toolbar>
              </v-card-title>
              <v-divider v-if="!appStore.formOnly" class="mx-4" />
              <ExampleWorkspaceSplit :show-data="showData">
                <ExampleForm
                  :web-component="appStore.useWebComponentView"
                  :host-key="formHostKey"
                  :state="formState"
                  :vuetify-config="vuetifyConfig"
                  :element-props="wrapperProps"
                  :show-header="!appStore.formOnly"
                  @change="onChange"
                  @validity-change="onValidityChange"
                  @handle-action="onHandleAction"
                />
                <template #data>
                  <ExampleEditorPanel
                    v-model="dataModel"
                    title="Data"
                    :configure="registerValidations"
                    @reload="reloadModel({ key: 'data', label: 'Data' })"
                    @apply="saveMonacoData"
                  />
                </template>
              </ExampleWorkspaceSplit>
            </v-card>
          </v-window-item>
          <v-window-item v-for="tab in visibleTabs" :key="tab.key" :value="tab.key">
            <ExampleEditorPanel
              v-model="models[tab.key].value"
              :title="tab.label"
              :configure="registerValidations"
              @reload="reloadModel(tab)"
              @apply="applyEditor[tab.key]"
            />
          </v-window-item>
        </v-window>
      </v-card>
      <v-snackbar v-model="snackbar" :timeout="snackbarTimeout">
        {{ snackbarText }}
        <template v-slot:actions>
          <v-btn variant="text" @click="snackbar = false"> Close </v-btn>
        </template>
      </v-snackbar>
    </v-container>
    <SubmitFeedbackDialog
      :feedback="submitFeedback"
      :title="submitTitle"
      @close="closeSubmitFeedback"
    />
  </div>
</template>
