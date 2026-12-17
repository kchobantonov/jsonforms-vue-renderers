<script setup lang="ts">
import type { ExampleDescription, ExampleInputDescription } from '@/core/types';
import {
  createDemoDataSnapshot,
  type createDemoExampleDataCache,
  createTranslator,
  DemoFontForms,
  fontExampleName,
  demoEditorTabs,
  type DemoEditorKind,
  type DemoActionEvent,
  downloadEmbeddedFormDocument,
  parseDemoEditorValue,
  resolveRendererConfig,
  useDemoEditorTabs,
  useDemoFormOverrides,
  useVisibleDemoTab,
  useDemoServerErrors,
  useDemoSubmitFeedback,
  useDemoValidation,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  FormContextKey,
  getLightDarkTheme,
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
  onBeforeUnmount,
  onUnmounted,
  provide,
  ref,
  shallowReactive,
  shallowRef,
  toRefs,
  useId,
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
import { useWorkspaceSchemaValidation } from '../core/jsonSchemaValidation';
import monaco from '../core/monaco';
import { useAppStore } from '../store';

import {
  vuetifyRenderersWithExtensions,
  vuetifyExtendedCells,
} from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';

import { themes } from '@/plugins/themes';

const props = defineProps<{
  example: ExampleDescription;
  exampleData: ReturnType<typeof createDemoExampleDataCache>;
}>();

const appStore = useAppStore();
const theme = useTheme();
const appearance = useDemoFormOverrides(
  () => props.example.name,
  computed(() => appStore.jsonforms.locale),
  computed(() => appStore.dark ?? theme.current.value.dark),
);
const formTheme = computed(() => {
  const available = theme.themes.value;
  return getLightDarkTheme(
    appearance.dark.value,
    theme.name.value,
    (name) => Object.prototype.hasOwnProperty.call(available, name),
    (name) => available[name].dark,
  );
});
const { submitFeedback, showSubmitFeedback, closeSubmitFeedback } = useDemoSubmitFeedback(
  () => props.example.name,
);
const submitTitle = computed(() => (appearance.locale.value === 'bg' ? 'Изпращане' : 'Submit'));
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
const workspaceId = useId();

function setEditorText(name: string, kind: DemoEditorKind, source?: string) {
  const uri = monaco.Uri.from({
    scheme: 'inmemory',
    authority: 'jsonforms-vuetify-workspace',
    path: `/${workspaceId}/${encodeURIComponent(name)}.${kind}.json`,
  });
  const text = source ?? '';
  const active = models[kind].value;
  if (active?.uri.toString() !== uri.toString()) {
    models[kind].value = monaco.editor.createModel(text, 'json', uri);
  } else if (active.getValue() !== text) {
    active.setValue(text);
  }
}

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
  const { data, ...input } = exampleProp.input;
  const example = cloneDeep(input);

  return {
    data: props.exampleData.restore(exampleProp, data),
    schema: example.schema,
    uischema: example.uischema,
    renderers: markRaw(vuetifyRenderersWithExtensions),
    cells: markRaw([...vuetifyExtendedCells]),
    config: example.config,
    readonly: appStore.jsonforms.readonly,
    uischemas: example.uischemas
      ? parseAndTransformUISchemaRegistryEntries(example.uischemas)
      : undefined,
    validationMode: appStore.jsonforms.validationMode,
    i18n: {
      locale: appearance.locale.value,
      translate: createTranslator(appearance.locale.value, example.i18n),
      translations: example.i18n,
    },
    additionalErrors: undefined,
    middleware: undefined,
  };
};

const state = shallowReactive<JsonFormsProps>(initialState(props.example));
useWorkspaceSchemaValidation(
  {
    schema: computed(() => schemaModel.value?.uri.toString()),
    uischema: computed(() => uischemaModel.value?.uri.toString()),
    data: computed(() => dataModel.value?.uri.toString()),
  },
  () => cloneDeep(state.schema),
);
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
  setEditorText(props.example.name, 'data', JSON.stringify(data, null, 2));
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
    if (appearance.isFormLocal.value) appearance.localLocale.value = locale;
    else appStore.jsonforms.locale = locale;
  };
  event.context.toggleDemoMode = () => {
    const dark = !appearance.dark.value;
    if (appearance.isFormLocal.value) appearance.localDark.value = dark;
    else appStore.dark = dark;
  };
  props.example.input.onHandleAction?.(event);
};

const saveMonacoSchema = () => {
  saveMonacoModel(
    schemaModel,
    (modelValue) => (state.schema = parseDemoEditorValue('schema', modelValue)),
    'New schema applied',
  );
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
        locale: appearance.locale.value,
        translate: createTranslator(appearance.locale.value, translations),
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

function loadOriginalModel(example: ExampleDescription, kind: DemoEditorKind) {
  const source =
    kind === 'uischemas'
      ? example.input.uischemas?.map((item) => ({ ...item, tester: item.tester?.toString() }))
      : example.input[kind];
  setEditorText(example.name, kind, JSON.stringify(source, null, 2));
}

function updateMonacoModels(example: ExampleDescription) {
  for (const { key } of demoEditorTabs) {
    if (key === 'data') setEditorText(example.name, key, JSON.stringify(state.data, null, 2));
    else loadOriginalModel(example, key);
  }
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

onBeforeUnmount(() => {
  props.exampleData.remember(props.example, state.data);
});

watch(
  () => props.example,
  (value, previous) => {
    props.exampleData.remember(previous, state.data);
    const next = initialState(value);
    committed.remember(next.data);
    Object.assign(state, next);
    updateMonacoModels(value);
  },
);

watch(
  [() => appStore.jsonforms.readonly, () => appStore.jsonforms.validationMode, appearance.locale],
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
  theme: formTheme.value,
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
  locale: appearance.locale.value,
  rtl: appStore.rtl,
  dark: appearance.localDark.value ?? appStore.dark,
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
        <v-card-title v-if="!appStore.formOnly" tag="h1" class="text-wrap text-break">
          {{ example.label }}
        </v-card-title>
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
                <DemoFontForms :enabled="example.name === fontExampleName">
                  <template #remove="{ remove }">
                    <v-btn variant="outlined" @click="remove">Remove first form</v-btn>
                  </template>
                  <template #form="{ peer, customStyle }">
                    <ExampleForm
                      :web-component="appStore.useWebComponentView"
                      :form-local="appearance.isFormLocal.value"
                      :host-key="formHostKey"
                      :state="formState"
                      :vuetify-config="vuetifyConfig"
                      :element-props="wrapperProps"
                      :show-header="!appStore.formOnly"
                      :peer="peer"
                      :custom-style="customStyle"
                      @change="onChange"
                      @validity-change="onValidityChange"
                      @handle-action="onHandleAction"
                    />
                  </template>
                </DemoFontForms>
                <template #data>
                  <ExampleEditorPanel
                    v-model="dataModel"
                    title="Data"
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
