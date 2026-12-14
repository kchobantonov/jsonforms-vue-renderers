<script setup lang="ts">
import type { ExampleDescription, ExampleInputDescription } from '@/core/types';
import {
  createTranslator,
  downloadEmbeddedFormDocument,
  parseDemoEditorValue,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  FormContextKey,
  parseAndTransformUISchemaRegistryEntries,
  ResolvedJsonForms,
  TemplateComponentsKey,
  VPane,
  VSplitpanes,
  type ActionEvent,
  type JsonFormsProps,
  type VuetifyConfig,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import type { JsonFormsChangeEvent } from '@jsonforms/vue';
import { defaultStyles, mergeStyles, ValidationIcon } from '@jsonforms/vue-vuetify';
import type { ErrorObject } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import find from 'lodash/find';
import isEqual from 'lodash/isEqual';
import {
  computed,
  inject,
  markRaw,
  onMounted,
  onUnmounted,
  provide,
  ref,
  shallowReactive,
  shallowRef,
  watch,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';
import type { VuetifyOptions } from 'vuetify';
import MonacoEditor from '../components/MonacoEditor.vue';
import JsonFormsVuetifyWrapper from '../components/JsonFormsVuetifyWrapper.vue';
import {
  configureDataValidation,
  configureJsonSchemaValidation,
  configureUISchemaValidation,
  getMonacoModelForUri,
} from '../core/jsonSchemaValidation';
import monaco, { type MonacoApi } from '../core/monaco';
import { useAppStore } from '../store';
import { resolveRendererConfig } from '../store/rendererConfig';

import {
  vuetifyRenderersWithExtensions,
  vuetifyExtendedCells,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import WebComponentLogo from '@/assets/WebComponentLogo.vue';

import { themes } from '@/plugins/themes';

const props = defineProps<{
  example: ExampleDescription;
}>();

const appStore = useAppStore();
// Initialize the custom element with a complete example when the schema and data change together.
const formHostKey = computed(() => Symbol(props.example.name));

const myStyles = mergeStyles(defaultStyles, {
  control: { root: 'my-control' },
});

provide('styles', myStyles);

const errors = ref<ErrorObject<string, Record<string, any>, unknown>[] | undefined>(undefined);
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
const effectiveConfig = computed(() =>
  resolveRendererConfig(state.config, appStore.jsonforms.configOverrides),
);
const formState = computed(() => ({ ...state, config: effectiveConfig.value }));
defineExpose({ exportForm, effectiveConfig });

watch(
  () => state.data,
  (data, previous) => {
    if (isEqual(data, previous)) return;
    dataModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toDataUri(props.example.name)),
      data !== undefined ? JSON.stringify(data, null, 2) : '',
    );
  },
);

const onChange = (event: JsonFormsChangeEvent): void => {
  state.data = event.data;
  errors.value = event.errors;
};

const onHandleAction = (event: ActionEvent): void => {
  if (props.example.input.onHandleAction) {
    props.example.input.onHandleAction(event);
  }
};

const reloadMonacoSchema = () => {
  const example = find(appStore.examples, (example) => example.name === appStore.exampleName);

  if (example) {
    schemaModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toSchemaUri(example.name)),
      example.input.schema === undefined ? '' : JSON.stringify(example.input.schema, null, 2),
    );
    toast('Original example schema loaded. Apply it to take effect.');
  }
};

const saveMonacoSchema = () => {
  saveMonacoModel(
    schemaModel,
    (modelValue) => {
      state.schema = parseDemoEditorValue('schema', modelValue);
      configureExampleDataValidation(props.example.name, state.schema);
    },
    'New schema applied',
  );
};

const configureExampleDataValidation = (name: string, schema: JsonFormsProps['schema']) =>
  configureDataValidation(
    monaco,
    `inmemory://${toSchemaUri(name)}`,
    toDataUri(name),
    cloneDeep(schema),
  );

const reloadMonacoUiSchema = () => {
  const example = find(appStore.examples, (example) => example.name === appStore.exampleName);

  if (example) {
    uischemaModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toUiSchemaUri(example.name)),
      example.input.uischema ? JSON.stringify(example.input.uischema, null, 2) : '',
    );
    toast('Original example UI schema loaded. Apply it to take effect.');
  }
};

const saveMonacoUiSchema = () => {
  saveMonacoModel(
    uischemaModel,
    (modelValue) => {
      state.uischema = parseDemoEditorValue('uischema', modelValue);
    },
    'New UI schema applied',
  );
};

const reloadMonacoUiSchemas = () => {
  const example = find(appStore.examples, (example) => example.name === appStore.exampleName);

  if (example) {
    uischemasModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toUiSchemasUri(example.name)),
      example.input.uischemas
        ? JSON.stringify(
            example.input.uischemas.map((item) => ({
              ...item,
              tester: item.tester?.toString(),
            })),
            null,
            2,
          )
        : '',
    );
    toast('Original example UI schemas loaded. Apply it to take effect.');
  }
};

const saveMonacoUiSchemas = () => {
  saveMonacoModel(
    uischemasModel,
    (modelValue) => {
      state.uischemas = modelValue
        ? parseAndTransformUISchemaRegistryEntries(modelValue)
        : undefined;
    },
    'New UI schemas applied',
  );
};

const reloadMonacoData = () => {
  const example = find(appStore.examples, (example) => example.name === appStore.exampleName);

  if (example) {
    dataModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toDataUri(example.name)),
      example.input.data !== undefined ? JSON.stringify(example.input.data, null, 2) : '',
    );
    toast('Original example data loaded. Apply it to take effect.');
  }
};

const saveMonacoData = () => {
  saveMonacoModel(
    dataModel,
    (modelValue) => {
      state.data = parseDemoEditorValue('data', modelValue);
    },
    'New data applied',
  );
};

const reloadMonacoI18N = () => {
  const example = find(appStore.examples, (example) => example.name === appStore.exampleName);

  if (example) {
    i18nModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toI18NUri(example.name)),
      example.input.i18n ? JSON.stringify(example.input.i18n, null, 2) : '',
    );
    toast('Original example i18n loaded. Apply it to take effect.');
  }
};

const saveMonacoI18N = () => {
  saveMonacoModel(
    i18nModel,
    (modelValue) => {
      state.i18n = {
        locale: appStore.jsonforms.locale,
        translate: createTranslator(
          appStore.jsonforms.locale,
          modelValue ? JSON.parse(modelValue) : {},
        ),
        translations: modelValue ? JSON.parse(modelValue) : {},
      };
    },
    'New i18n applied',
  );
};

const reloadMonacoConfig = () => {
  const example = find(appStore.examples, (example) => example.name === appStore.exampleName);

  if (example) {
    configModel.value = getMonacoModelForUri(
      monaco.Uri.parse(toConfigUri(example.name)),
      example.input.config ? JSON.stringify(example.input.config, null, 2) : '',
    );
    toast('Original example config loaded. Apply it to take effect.');
  }
};

const saveMonacoConfig = () => {
  saveMonacoModel(
    configModel,
    (modelValue) => {
      state.config = modelValue ? JSON.parse(modelValue) : {};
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
        `inmemory://${toSchemaUri(example.name)}`,
        toDataUri(example.name),
        typeof schema === 'object' ? { ...schema, title: example.label } : schema,
      );
    }
  }
};

const updateMonacoModels = (example: ExampleDescription) => {
  configureExampleDataValidation(example.name, example.input.schema);
  schemaModel.value = getMonacoModelForUri(
    monaco.Uri.parse(toSchemaUri(example.name)),
    example.input.schema === undefined ? '' : JSON.stringify(example.input.schema, null, 2),
  );

  uischemaModel.value = getMonacoModelForUri(
    monaco.Uri.parse(toUiSchemaUri(example.name)),
    example.input.uischema ? JSON.stringify(example.input.uischema, null, 2) : '',
  );

  uischemasModel.value = getMonacoModelForUri(
    monaco.Uri.parse(toUiSchemasUri(example.name)),
    example.input.uischemas
      ? JSON.stringify(
          example.input.uischemas.map((item) => ({
            ...item,
            tester: item.tester?.toString(),
          })),
          null,
          2,
        )
      : '',
  );

  dataModel.value = getMonacoModelForUri(
    monaco.Uri.parse(toDataUri(example.name)),
    example.input.data !== undefined ? JSON.stringify(example.input.data, null, 2) : '',
  );

  i18nModel.value = getMonacoModelForUri(
    monaco.Uri.parse(toI18NUri(example.name)),
    example.input.i18n ? JSON.stringify(example.input.i18n, null, 2) : '',
  );

  configModel.value = getMonacoModelForUri(
    monaco.Uri.parse(toConfigUri(example.name)),
    example.input.config ? JSON.stringify(example.input.config, null, 2) : '',
  );
};

const toSchemaUri = (id: string): string => {
  return `${id}.schema.json`;
};
const toUiSchemaUri = (id: string): string => {
  return `${id}.uischema.json`;
};
const toUiSchemasUri = (id: string): string => {
  return `${id}.uischemas.json`;
};
const toDataUri = (id: string): string => {
  return `${id}.data.json`;
};
const toI18NUri = (id: string): string => {
  return `${id}.i18n.json`;
};
const toConfigUri = (id: string): string => {
  return `${id}.config.json`;
};
const toast = (message: string): void => {
  snackbar.value = true;
  snackbarText.value = message;
};

onMounted(() => {
  updateMonacoModels(props.example);
});

watch(
  () => props.example,
  (value) => {
    updateMonacoModels(props.example);
    // reset state when example changes
    Object.assign(state, initialState(value));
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
  theme: appStore.theme,
  rtl: appStore.rtl,
  defaults: fieldDefaults.value,
}));

const wrapperProps = computed(() => ({
  data: state.data,
  schema: state.schema,
  uischema: state.uischema,
  uischemas: state.uischemas,
  additionalErrors: state.additionalErrors,
  config: effectiveConfig.value,
  validationMode: state.validationMode,
  readonly: state.readonly,
  locale: state.i18n?.locale ?? 'en',
  rtl: appStore.rtl,
  dark: appStore.dark,
  translations: state.i18n?.translations,
  vuetifyOptions: vuetifyOptions.value,
  onChange: onChange,
  onHandleAction: onHandleAction,
}));
</script>

<template>
  <div>
    <v-container fluid class="demo" v-if="!appStore.formOnly">
      <v-card style="overflow: visible">
        <v-card-title>{{ example.label }}</v-card-title>
        <v-card-text>
          <v-tabs v-model="appStore.activeTab">
            <v-tab value="demo"
              >{{ appStore.layout == 'demo-and-data' ? 'Demo and Data' : 'Demo'
              }}<validation-icon v-if="errors" :errors="errors"></validation-icon
            ></v-tab>
            <v-spacer expand />
            <v-tab value="schema">Schema</v-tab>
            <v-tab value="uischema">UI Schema</v-tab>
            <v-tab value="uischemas">UI Schemas</v-tab>
            <v-tab value="i18n">Internationalization</v-tab>
            <v-tab value="config">Config</v-tab>
            <v-tab v-if="appStore.layout !== 'demo-and-data'" value="data">Data</v-tab>
          </v-tabs>
        </v-card-text>
        <v-window v-model="appStore.activeTab" style="overflow: visible">
          <v-window-item value="demo">
            <v-card style="overflow: visible">
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>JSONForm</v-toolbar-title>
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
              <v-divider class="mx-4"></v-divider>
              <div class="json-forms">
                <v-splitpanes :rtl="appStore.rtl" v-if="appStore.layout === 'demo-and-data'">
                  <v-pane min-size="20" style="overflow: visible">
                    <v-card style="overflow: visible">
                      <v-card-title>
                        <v-toolbar flat>
                          <v-toolbar-title>Demo</v-toolbar-title>
                          <v-spacer></v-spacer>
                        </v-toolbar>
                      </v-card-title>
                      <v-divider class="mx-4"></v-divider>
                      <json-forms-vuetify-wrapper
                        v-if="appStore.useWebComponentView"
                        :key="formHostKey"
                        v-bind="wrapperProps"
                      >
                        <v-row slot="form-header" justify="end" class="pr-4 mt-1">
                          <v-col cols="auto">
                            <v-tooltip location="bottom">
                              <template v-slot:activator="{ props }">
                                <WebComponentLogo
                                  v-bind="props"
                                  height="24"
                                  width="24"
                                ></WebComponentLogo>
                              </template>
                              <div class="text-center">
                                <div class="font-weight-medium">WebComponent View</div>
                                <div class="text-caption">
                                  Icon rendered via webcomponent slot<br />
                                  <em>(form-header)</em>
                                </div>
                              </div>
                            </v-tooltip>
                          </v-col>
                        </v-row>
                      </json-forms-vuetify-wrapper>
                      <resolved-json-forms
                        v-else
                        :state="formState"
                        :vuetify-config="vuetifyConfig"
                        @change="onChange"
                        @handleAction="onHandleAction"
                      ></resolved-json-forms>
                    </v-card>
                  </v-pane>
                  <v-pane>
                    <v-card>
                      <v-card-title>
                        <v-toolbar flat>
                          <v-toolbar-title>Data</v-toolbar-title>
                          <v-spacer></v-spacer>
                          <v-tooltip location="bottom">
                            <template v-slot:activator="{ props }">
                              <v-btn icon @click="reloadMonacoData" v-bind="props">
                                <v-icon>$reload</v-icon>
                              </v-btn>
                            </template>
                            {{ `Reload Example Data` }}
                          </v-tooltip>
                          <v-tooltip location="bottom">
                            <template v-slot:activator="{ props }">
                              <v-btn
                                icon
                                aria-label="Apply Data"
                                @click="saveMonacoData"
                                v-bind="props"
                              >
                                <v-icon>$save</v-icon>
                              </v-btn>
                            </template>
                            {{ `Apply Change To Example Data` }}
                          </v-tooltip>
                        </v-toolbar>
                      </v-card-title>
                      <v-divider class="mx-4"></v-divider>
                      <monaco-editor
                        language="json"
                        v-model="dataModel"
                        style="height: calc(100vh - 100px)"
                        :editorBeforeMount="registerValidations"
                      ></monaco-editor>
                    </v-card>
                  </v-pane>
                </v-splitpanes>
                <div v-else>
                  <json-forms-vuetify-wrapper
                    v-if="appStore.useWebComponentView"
                    :key="formHostKey"
                    v-bind="wrapperProps"
                  >
                    <v-row slot="form-header" justify="end" class="pr-4 mt-1">
                      <v-col cols="auto">
                        <v-tooltip location="bottom">
                          <template v-slot:activator="{ props }">
                            <WebComponentLogo
                              v-bind="props"
                              height="24"
                              width="24"
                            ></WebComponentLogo>
                          </template>
                          <div class="text-center">
                            <div class="font-weight-medium">WebComponent View</div>
                            <div class="text-caption">
                              Icon rendered via webcomponent slot<br />
                              <em>(form-header)</em>
                            </div>
                          </div>
                        </v-tooltip>
                      </v-col>
                    </v-row></json-forms-vuetify-wrapper
                  >
                  <resolved-json-forms
                    v-else
                    :state="formState"
                    :vuetify-config="vuetifyConfig"
                    @change="onChange"
                    @handleAction="onHandleAction"
                  ></resolved-json-forms>
                </div>
              </div>
            </v-card>
          </v-window-item>
          <v-window-item value="schema">
            <v-card>
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>Schema</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="reloadMonacoSchema" v-bind="props">
                        <v-icon>$reload</v-icon>
                      </v-btn>
                    </template>
                    {{ `Reload Example Schema` }}
                  </v-tooltip>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        icon
                        aria-label="Apply Schema"
                        @click="saveMonacoSchema"
                        v-bind="props"
                      >
                        <v-icon>$save</v-icon>
                      </v-btn>
                    </template>
                    {{ `Apply Change To Example Schema` }}
                  </v-tooltip>
                </v-toolbar>
              </v-card-title>
              <v-divider class="mx-4"></v-divider>
              <monaco-editor
                :language="`json`"
                v-model="schemaModel"
                style="height: calc(100vh - 100px)"
                :editorBeforeMount="registerValidations"
              ></monaco-editor>
            </v-card>
          </v-window-item>
          <v-window-item value="uischema">
            <v-card>
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>UI Schema</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="reloadMonacoUiSchema" v-bind="props">
                        <v-icon>$reload</v-icon>
                      </v-btn>
                    </template>
                    {{ `Reload Example UI Schema` }}
                  </v-tooltip>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="saveMonacoUiSchema" v-bind="props">
                        <v-icon>$save</v-icon>
                      </v-btn>
                    </template>
                    {{ `Apply Change To Example UI Schema` }}
                  </v-tooltip>
                </v-toolbar>
              </v-card-title>
              <v-divider class="mx-4"></v-divider>
              <monaco-editor
                language="json"
                v-model="uischemaModel"
                style="height: calc(100vh - 100px)"
                :editorBeforeMount="registerValidations"
              ></monaco-editor>
            </v-card>
          </v-window-item>
          <v-window-item value="uischemas">
            <v-card>
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>UI Schemas</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="reloadMonacoUiSchemas" v-bind="props">
                        <v-icon>$reload</v-icon>
                      </v-btn>
                    </template>
                    {{ `Reload Example UI Schemas` }}
                  </v-tooltip>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="saveMonacoUiSchemas" v-bind="props">
                        <v-icon>$save</v-icon>
                      </v-btn>
                    </template>
                    {{ `Apply Change To Example UI Schemas` }}
                  </v-tooltip>
                </v-toolbar>
              </v-card-title>
              <v-divider class="mx-4"></v-divider>
              <monaco-editor
                language="json"
                v-model="uischemasModel"
                style="height: calc(100vh - 100px)"
                :editorBeforeMount="registerValidations"
              ></monaco-editor>
            </v-card>
          </v-window-item>
          <v-window-item value="i18n">
            <v-card>
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>Internationalization</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="reloadMonacoI18N" v-bind="props">
                        <v-icon>$reload</v-icon>
                      </v-btn>
                    </template>
                    {{ `Reload Example Internationalization` }}
                  </v-tooltip>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="saveMonacoI18N" v-bind="props">
                        <v-icon>$save</v-icon>
                      </v-btn>
                    </template>
                    {{ `Apply Change To Example Internationalization` }}
                  </v-tooltip>
                </v-toolbar>
              </v-card-title>
              <v-divider class="mx-4"></v-divider>
              <monaco-editor
                language="json"
                v-model="i18nModel"
                style="height: calc(100vh - 100px)"
                :editorBeforeMount="registerValidations"
              ></monaco-editor>
            </v-card>
          </v-window-item>
          <v-window-item value="config">
            <v-card>
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>Config</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        icon
                        aria-label="Reload Config"
                        @click="reloadMonacoConfig"
                        v-bind="props"
                      >
                        <v-icon>$reload</v-icon>
                      </v-btn>
                    </template>
                    {{ `Reload Example Config` }}
                  </v-tooltip>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        icon
                        aria-label="Apply Config"
                        @click="saveMonacoConfig"
                        v-bind="props"
                      >
                        <v-icon>$save</v-icon>
                      </v-btn>
                    </template>
                    {{ `Apply Change To Example Config` }}
                  </v-tooltip>
                </v-toolbar>
              </v-card-title>
              <v-divider class="mx-4"></v-divider>
              <monaco-editor
                language="json"
                v-model="configModel"
                style="height: calc(100vh - 100px)"
                :editorBeforeMount="registerValidations"
              ></monaco-editor>
            </v-card>
          </v-window-item>
          <v-window-item value="data">
            <v-card>
              <v-card-title>
                <v-toolbar flat>
                  <v-toolbar-title>Data</v-toolbar-title>
                  <v-spacer></v-spacer>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon @click="reloadMonacoData" v-bind="props">
                        <v-icon>$reload</v-icon>
                      </v-btn>
                    </template>
                    {{ `Reload Example Data` }}
                  </v-tooltip>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-btn icon aria-label="Apply Data" @click="saveMonacoData" v-bind="props">
                        <v-icon>$save</v-icon>
                      </v-btn>
                    </template>
                    {{ `Apply Change To Example Data` }}
                  </v-tooltip>
                </v-toolbar>
              </v-card-title>
              <v-divider class="mx-4"></v-divider>
              <monaco-editor
                language="json"
                v-model="dataModel"
                style="height: calc(100vh - 100px)"
                :editorBeforeMount="registerValidations"
              ></monaco-editor>
            </v-card>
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
    <div class="json-forms" v-else>
      <json-forms-vuetify-wrapper
        v-if="appStore.useWebComponentView"
        :key="formHostKey"
        v-bind="wrapperProps"
      ></json-forms-vuetify-wrapper>

      <resolved-json-forms
        v-else
        :state="formState"
        :vuetify-config="vuetifyConfig"
        @change="onChange"
        @handleAction="onHandleAction"
      ></resolved-json-forms>
    </div>
  </div>
</template>
