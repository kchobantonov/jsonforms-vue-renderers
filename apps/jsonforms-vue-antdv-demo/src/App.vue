<template>
  <ConfigProvider :theme="themeConfig" :direction="rtl ? 'rtl' : 'ltr'">
    <div class="app-shell" :class="{ 'app-dark': dark, 'app-rtl': rtl }" :dir="rtl ? 'rtl' : 'ltr'">
      <header class="topbar">
        <Tooltip :title="sidebarOpen ? 'Hide navigation' : 'Show navigation'">
          <Button
            type="text"
            shape="circle"
            :aria-label="sidebarOpen ? 'Hide navigation' : 'Show navigation'"
            @click="sidebarOpen = !sidebarOpen"
          >
            <MenuFoldOutlined v-if="sidebarOpen" />
            <MenuUnfoldOutlined v-else />
          </Button>
        </Tooltip>
        <button class="brand" type="button" @click="exampleName = ''">
          <AntDesignVueLogo class="brand-logo" />
          <span>
            <strong>JSON Forms</strong>
            <small>Vue · Ant Design</small>
          </span>
        </button>
        <div class="topbar-actions">
          <Button type="text" @click="formDocumentInput?.click()">Import form</Button>
          <Button v-if="currentExample" type="text" @click="exportForm">Export form</Button>
          <input
            ref="formDocumentInput"
            type="file"
            accept=".form.json,application/json"
            hidden
            @change="importForm"
          />
          <Tooltip
            v-if="!home && currentExample"
            :title="formOnly ? 'Show full app' : 'Show form only'"
          >
            <Button
              type="text"
              shape="circle"
              :aria-label="formOnly ? 'Show full app' : 'Show form only'"
              @click="formOnly = !formOnly"
            >
              <FullscreenOutlined v-if="formOnly" />
              <FullscreenExitOutlined v-else />
            </Button>
          </Tooltip>
          <Tooltip
            v-if="!home && currentExample"
            :title="useWebComponent ? 'Use Vue renderer' : 'Use web component'"
          >
            <Button
              type="text"
              shape="circle"
              :class="{ 'topbar-toggle-active': useWebComponent }"
              :aria-label="useWebComponent ? 'Use Vue renderer' : 'Use web component'"
              :aria-pressed="useWebComponent"
              @click="useWebComponent = !useWebComponent"
            >
              <WebComponentLogo
                :animate="useWebComponent"
                :on-surface-color="dark ? '#f9fafb' : '#111827'"
              />
            </Button>
          </Tooltip>
          <Tooltip title="GitHub">
            <Button
              type="text"
              shape="circle"
              aria-label="GitHub"
              href="https://github.com/kchobantonov/jsonforms-vue-renderers"
              rel="noopener"
              target="_blank"
            >
              <GithubOutlined />
            </Button>
          </Tooltip>
          <Popover title="Theme mode" trigger="click" placement="bottomRight">
            <template #content>
              <div class="theme-popover-content">
                <Segmented v-model:value="mode" :options="modeOptions" />
              </div>
            </template>
            <Button type="text" shape="circle" aria-label="Customize theme" title="Customize theme">
              <BgColorsOutlined />
            </Button>
          </Popover>
          <Tooltip title="Settings">
            <Button type="text" shape="circle" aria-label="Settings" @click="settingsOpen = true">
              <SettingOutlined />
            </Button>
          </Tooltip>
        </div>
      </header>

      <aside v-if="!formOnly && sidebarOpen" class="sidebar">
        <InputSearch v-model:value="search" placeholder="Search examples" allow-clear />
        <nav>
          <button
            v-for="example in filteredExamples"
            :key="example.name"
            type="button"
            :class="{ active: currentExample?.name === example.name && !home }"
            @click="openExample(example.name)"
          >
            {{ example.label }}
          </button>
        </nav>
      </aside>

      <main :class="{ 'form-only': formOnly, 'no-sidebar': !sidebarOpen || formOnly }">
        <section v-if="home" class="hero">
          <AntDesignVueLogo class="hero-logo" />
          <div>
            <h1>JSON Forms Ant Design Vue</h1>
            <p>
              Renderer suite for JSON Forms 3.8 with Ant Design Vue controls, advanced layouts,
              templates, actions, and web component support.
            </p>
            <Button type="primary" size="large" @click="openExample('main')"> Open Demo </Button>
          </div>
        </section>

        <section v-else-if="currentExample" class="workspace">
          <div v-if="!formOnly" class="workspace-title">
            <h1>{{ currentExample.label }}</h1>
          </div>

          <div v-if="formOnly" class="form-card standalone" :key="currentExample.name">
            <JsonFormsHost />
          </div>

          <Tabs v-else v-model:active-key="activeTab" class="demo-tabs">
            <TabPane key="demo">
              <template #tab>
                <span class="demo-tab-label">
                  {{ layout === 'demo-and-data' ? 'Demo and Data' : 'Demo' }}
                  <Tooltip v-if="errors.length" placement="bottom">
                    <template #title>
                      <div class="demo-validation-tooltip">
                        <strong>Validation Errors</strong>
                        <span
                          v-for="(message, index) in validationMessages"
                          :key="`${message}-${index}`"
                        >
                          {{ message }}
                        </span>
                      </div>
                    </template>
                    <span
                      class="demo-tab-validation"
                      tabindex="0"
                      :aria-label="`${errors.length} validation errors`"
                    >
                      <ExclamationCircleOutlined class="demo-tab-validation-icon" />
                      <span class="demo-tab-validation-badge" aria-hidden="true">
                        {{ errors.length }}
                      </span>
                    </span>
                  </Tooltip>
                </span>
              </template>
              <Splitpanes v-if="layout === 'demo-and-data'" class="demo-splitter" :rtl="rtl">
                <Pane class="demo-splitter-main" :size="72" :min-size="20">
                  <DemoPanel />
                </Pane>
                <Pane class="demo-splitter-data" :size="28" :min-size="20">
                  <EditorPanel
                    :model-value="readModel('data')"
                    @update:model-value="updateModel('data', $event)"
                    title="Data"
                    :dark="dark"
                    @reload="reloadModel('data')"
                    @apply="applyModel('data')"
                  />
                </Pane>
              </Splitpanes>
              <div v-else class="panel">
                <DemoPanel />
              </div>
            </TabPane>
            <TabPane v-for="tab in visibleEditorTabs" :key="tab.key" :tab="tab.label">
              <EditorPanel
                :model-value="readModel(tab.key)"
                @update:model-value="updateModel(tab.key, $event)"
                :title="tab.label"
                :dark="dark"
                @reload="reloadModel(tab.key)"
                @apply="applyModel(tab.key)"
              />
            </TabPane>
          </Tabs>
        </section>
      </main>

      <Drawer
        v-model:open="settingsOpen"
        title="Settings"
        placement="right"
        width="min(30rem, 94vw)"
      >
        <div class="settings-section">
          <label>Mode</label>
          <Segmented v-model:value="mode" :options="modeOptions" />
        </div>
        <div class="settings-section">
          <label>Direction</label>
          <Switch v-model:checked="rtl" checked-children="RTL" un-checked-children="LTR" />
        </div>
        <div class="settings-section">
          <label>Locale</label>
          <Select v-model:value="locale" :options="localeOptions" />
        </div>
        <div class="settings-section">
          <label>Validation</label>
          <Select v-model:value="validationMode" :options="validationOptions" />
        </div>
        <div class="settings-section">
          <label>Demo layout</label>
          <Select v-model:value="layout" :options="layoutOptions" />
        </div>
        <div class="settings-section toggles">
          <Checkbox v-model:checked="readonly">Read-only</Checkbox>
          <Checkbox v-model:checked="hideRequiredAsterisk">Hide required asterisk</Checkbox>
          <Checkbox v-model:checked="showUnfocusedDescription">Show descriptions</Checkbox>
          <Checkbox v-model:checked="restrict">Restrict max length/items</Checkbox>
          <Checkbox v-model:checked="trim">Trim text values</Checkbox>
          <Checkbox v-model:checked="breakHorizontal">Break horizontal layouts</Checkbox>
          <Checkbox v-model:checked="enableFilterErrorsBeforeTouch">
            Filter errors before touch
          </Checkbox>
          <Checkbox v-model:checked="allowAdditionalPropertiesIfMissing">
            Allow additional properties by default
          </Checkbox>
          <Checkbox v-model:checked="hideCheckboxLabel">Hide checkbox labels</Checkbox>
        </div>
        <div class="settings-section">
          <label for="filter-error-keywords">Filtered error keywords</label>
          <Input
            id="filter-error-keywords"
            v-model:value="filterErrorKeywordsBeforeTouch"
            placeholder="required, minLength, pattern"
            :disabled="!enableFilterErrorsBeforeTouch"
          />
        </div>
      </Drawer>
    </div>
  </ConfigProvider>
</template>

<script setup lang="ts">
import {
  MonacoEditor,
  cloneDemoValue,
  createDemoExamples,
  downloadEmbeddedFormDocument,
  parseEmbeddedFormDocument,
  createTranslator,
  formatValidationErrors,
  demoFormElementInputs,
  parseDemoEditorValue,
  type DemoEditorKind as EditorKey,
  type DemoExample,
  useHistoryHash,
  useHistoryHashQuery,
} from '@chobantonov/jsonforms-vue-demo-common';
import { antdvCells, antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import {
  FormContextKey,
  antdvExtendedCells,
  antdvExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-antdv-extended-renderers';
import type { JsonFormsUISchemaRegistryEntry, ValidationMode } from '@jsonforms/core';
import { NOT_APPLICABLE } from '@jsonforms/core';
import {
  createAjv,
  provideAdditionalErrors,
  schemaDialect,
  withConditionalFields,
  schemaResourceView,
  schemaPresentationRenderers,
  withValidatorPolicy,
  useInferredJsonSchema,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import {
  BgColorsOutlined,
  ExclamationCircleOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  GithubOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
} from '@ant-design/icons-vue';
import {
  Button,
  Checkbox,
  ConfigProvider,
  Drawer,
  Input,
  Popover,
  Segmented,
  Select,
  Space,
  Switch,
  TabPane,
  Tabs,
  Tooltip,
  message,
  theme as antdTheme,
} from 'ant-design-vue';
import {
  computed,
  toRaw,
  defineComponent,
  h,
  markRaw,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  shallowReactive,
  watch,
} from 'vue';
import { Pane, Splitpanes } from 'splitpanes';
import 'splitpanes/dist/splitpanes.css';
import AntDesignVueLogo from './assets/AntDesignVueLogo.vue';
import WebComponentLogo from './assets/WebComponentLogo.vue';
import { useLocalStorage } from './store/urlState';

const InputSearch = Input.Search;
const EditorPanel = defineComponent({
  props: {
    title: { type: String, required: true },
    modelValue: { type: String, required: true },
    dark: Boolean,
  },
  emits: ['update:modelValue', 'reload', 'apply'],
  setup(props, { emit }) {
    return () =>
      h('div', { class: 'editor-panel panel' }, [
        h('div', { class: 'editor-heading' }, [
          h('h2', props.title),
          h(Space, () => [
            h(Button, { onClick: () => emit('reload') }, () => 'Reload'),
            h(Button, { type: 'primary', onClick: () => emit('apply') }, () => 'Apply'),
          ]),
        ]),
        h(MonacoEditor, {
          modelValue: props.modelValue,
          dark: props.dark,
          'onUpdate:modelValue': (value: string) => emit('update:modelValue', value),
        }),
      ]);
  },
});

const locale = useLocalStorage<string>('antdv-example-locale', 'en');
const mode = useLocalStorage<'system' | 'light' | 'dark'>('antdv-example-mode', 'system');
const systemDark = ref(false);
const rtl = ref(false);
const readonly = useHistoryHashQuery<boolean>('read-only', false);
const formOnly = useHistoryHashQuery<boolean>('form-only', false);
const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
const sidebarOpen = useHistoryHashQuery<boolean>('drawer', true);
const validationMode = ref<ValidationMode>('ValidateAndShow');
const layout = useLocalStorage<'' | 'demo-and-data'>('antdv-example-layout', '');
const activeTab = useHistoryHashQuery<string>('active-tab', 'demo');
const settingsOpen = ref(false);
const search = ref('');
const exampleName = useHistoryHash('');
const hideRequiredAsterisk = ref(true);
const showUnfocusedDescription = ref(false);
const restrict = ref(true);
const trim = ref(false);
const breakHorizontal = ref(false);
const enableFilterErrorsBeforeTouch = ref(false);
const filterErrorKeywordsBeforeTouch = ref('required');
const allowAdditionalPropertiesIfMissing = ref(false);
const hideCheckboxLabel = ref(false);
const state = shallowReactive<Record<string, any>>({});
const errors = ref<any[]>([]);
const validationMessages = computed(() => formatValidationErrors(errors.value));
let mediaQuery: MediaQueryList | undefined;

const formDocumentInput = ref<HTMLInputElement>();
const importedExample = ref<DemoExample>();
const examples = computed(() => [
  ...(importedExample.value ? [importedExample.value] : []),
  ...createDemoExamples(
    'antdv',
    () => locale.value,
    (next) => {
      locale.value = next;
    },
  ),
]);
const currentExample = computed(() =>
  examples.value.find((item) => item.name === exampleName.value),
);
const home = computed(() => !currentExample.value);
const filteredExamples = computed(() => {
  const needle = search.value.trim().toLowerCase();
  return needle
    ? examples.value.filter((item) => item.label.toLowerCase().includes(needle))
    : examples.value;
});
const dark = computed(() => {
  if (mode.value === 'dark') return true;
  if (mode.value === 'light') return false;
  return systemDark.value;
});
const themeConfig = computed(() => ({
  algorithm: dark.value ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
}));
const filterErrorKeywords = computed(() =>
  filterErrorKeywordsBeforeTouch.value
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean),
);

const models = reactive<Record<EditorKey, string>>({
  schema: '',
  uischema: '',
  uischemas: '',
  i18n: '',
  config: '',
  data: '',
});
const originals = reactive<Record<EditorKey, string>>({ ...models });
const editorTabs: Array<{ key: EditorKey; label: string }> = [
  { key: 'schema', label: 'Schema' },
  { key: 'uischema', label: 'UI Schema' },
  { key: 'uischemas', label: 'UI Schemas' },
  { key: 'i18n', label: 'Internationalization' },
  { key: 'config', label: 'Config' },
  { key: 'data', label: 'Data' },
];
const visibleEditorTabs = computed(() =>
  layout.value === 'demo-and-data' ? editorTabs.filter((tab) => tab.key !== 'data') : editorTabs,
);

const parseRegistry = (value: unknown): JsonFormsUISchemaRegistryEntry[] => {
  if (!Array.isArray(value)) return [];
  return value.map((entry: any) => ({
    ...entry,
    tester:
      typeof entry.tester === 'string'
        ? Function('NOT_APPLICABLE', `return (${entry.tester})`)(NOT_APPLICABLE)
        : (entry.tester ?? (() => NOT_APPLICABLE)),
  }));
};
const translations = computed(() => (state.i18n?.translations ?? {}) as Record<string, unknown>);
const renderers = markRaw(withConditionalFields([...antdvRenderers, ...antdvExtendedRenderers]));
const cells = markRaw([...antdvExtendedCells, ...antdvCells]);
const webComponentCustomStyle = `
  .jsonforms-antdv-webcomponent {
    background: var(--surface-card);
  }
`;
const jsonFormsProps = computed(() => ({
  data: state.data,
  schema: state.schema,
  uischema: state.uischema,
  uischemas: state.uischemas,
  additionalErrors: state.additionalErrors ?? [],
  config: {
    ...(state.config ?? {}),
    hideRequiredAsterisk: hideRequiredAsterisk.value,
    showUnfocusedDescription: showUnfocusedDescription.value,
    restrict: restrict.value,
    trim: trim.value,
    breakHorizontal: breakHorizontal.value,
    enableFilterErrorsBeforeTouch: enableFilterErrorsBeforeTouch.value,
    filterErrorKeywordsBeforeTouch: filterErrorKeywords.value,
    allowAdditionalPropertiesIfMissing: allowAdditionalPropertiesIfMissing.value,
    hideCheckboxLabel: hideCheckboxLabel.value,
  },
  readonly: readonly.value,
  validationMode: validationMode.value,
  renderers,
  cells,
  i18n: {
    locale: locale.value,
    translate: createTranslator(locale.value, translations.value),
  },
}));

const appStore = reactive({
  jsonforms: {
    locale,
    readonly,
    validationMode,
    get config() {
      return jsonFormsProps.value.config;
    },
  },
  mode,
});
const formContext = ref<FormContext>({
  get data() {
    return state.data;
  },
  set data(value) {
    state.data = value;
    models.data = stringify(value);
  },
  get locale() {
    return locale.value;
  },
  get translate() {
    return jsonFormsProps.value.i18n.translate;
  },
  get errors() {
    return errors.value;
  },
  appStore,
  async fireActionEvent(action, params, el, element) {
    const event: ActionEvent = {
      action,
      context: formContext.value,
      params: params ? { ...params } : {},
      $el: el,
      element,
    };
    await currentExample.value?.onHandleAction?.(event as any);
    await event.callback?.(event);
  },
});
provide(FormContextKey, formContext);

const JsonFormsHost = defineComponent({
  setup() {
    const i18n = computed(() => state.i18n);
    const dialect = computed(() => schemaDialect(state.schema));
    const ajv = computed(() => createAjv(i18n, undefined, dialect.value));
    const { additionalErrors, wrapMiddleware, withAdditionalErrors } = provideAdditionalErrors(
      () => jsonFormsProps.value.additionalErrors,
    );
    const middleware = wrapMiddleware(withValidatorPolicy(() => jsonFormsProps.value.config));
    const { inferred, formData, recordFormData } = useInferredJsonSchema(
      () => state.schema,
      () => state.data,
    );
    const effectiveSchema = computed(() => jsonFormsProps.value.schema ?? inferred.value);
    const schemaView = computed(() => {
      const source = effectiveSchema.value;
      return source === undefined ? undefined : schemaResourceView(toRaw(source), ajv.value);
    });
    const resourceRenderers = computed(() => {
      const source = effectiveSchema.value;
      const view = schemaView.value;
      return source === undefined || !view
        ? renderers
        : schemaPresentationRenderers(renderers, source, view);
    });
    return () =>
      useWebComponent.value
        ? h(
            'jsonforms-vue-antdv',
            {
              ...demoFormElementInputs(jsonFormsProps.value.data, jsonFormsProps.value.schema),
              uischema: jsonFormsProps.value.uischema,
              uischemas: jsonFormsProps.value.uischemas,
              config: jsonFormsProps.value.config,
              readonly: jsonFormsProps.value.readonly,
              validationMode: jsonFormsProps.value.validationMode,
              locale: locale.value,
              translations: translations.value,
              additionalErrors: jsonFormsProps.value.additionalErrors,
              customStyle: webComponentCustomStyle,
              dark: dark.value,
              mode: mode.value,
              rtl: rtl.value,
              onChange: handleElementChange,
              onHandleAction: handleElementAction,
            },
            [
              h('div', { slot: 'form-header', class: 'webcomponent-form-header' }, [
                h(WebComponentLogo),
              ]),
            ],
          )
        : schemaView.value?.unresolved.length
          ? h(
              'div',
              { role: 'alert' },
              `Schema references must be supplied by the host: ${schemaView.value.unresolved.join(', ')}`,
            )
          : h(JsonForms, {
              ...jsonFormsProps.value,
              renderers: resourceRenderers.value,
              data: formData.value,
              schema: effectiveSchema.value,
              ajv: ajv.value,
              additionalErrors: additionalErrors.value,
              middleware,
              onChange: (event: JsonFormsChangeEvent) => {
                recordFormData(event.data);
                handleChange(withAdditionalErrors(event));
              },
            });
  },
});

const DemoPanel = defineComponent({
  setup() {
    return () =>
      h('div', [
        h('div', { class: 'jsonform-toolbar' }, [
          h('h2', 'JSON Forms'),
          h(Space, { wrap: true }, () =>
            (currentExample.value?.actions ?? []).map((action: any) =>
              h(
                Button,
                {
                  key: action.label,
                  onClick: () => applyExampleAction(action),
                },
                () => action.label,
              ),
            ),
          ),
        ]),
        h('div', { class: 'form-card', key: currentExample.value?.name }, [h(JsonFormsHost)]),
      ]);
  },
});

const stringify = (value: unknown) => (value === undefined ? '' : JSON.stringify(value, null, 2));
const loadExample = (example: DemoExample) => {
  state.schema = cloneDemoValue(example.schema);
  state.uischema = cloneDemoValue(example.uischema);
  state.uischemas = parseRegistry(cloneDemoValue(example.uischemas ?? []));
  state.config = cloneDemoValue(example.config ?? {});
  state.additionalErrors = cloneDemoValue((example as any).additionalErrors ?? []);
  state.data = cloneDemoValue(example.data);
  state.i18n = example.i18n;
  const source = {
    schema: example.schema,
    uischema: example.uischema,
    uischemas: example.uischemas ?? [],
    i18n: (example.i18n as any)?.translations ?? {},
    config: example.config ?? {},
    data: example.data,
  };
  for (const key of Object.keys(source) as EditorKey[]) {
    models[key] = stringify(source[key]);
    originals[key] = models[key];
  }
  errors.value = [];
};
const openExample = (name: string) => {
  activeTab.value = 'demo';
  exampleName.value = name;
};
const importForm = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const { i18n, ...parts } = parseEmbeddedFormDocument(await file.text());
    importedExample.value = {
      ...parts,
      name: 'imported-form',
      label: file.name,
      i18n: { translations: i18n },
    } as DemoExample;
    formOnly.value = false;
    openExample('imported-form');
  } catch (error) {
    void message.error(String(error));
  }
};

const exportForm = () => {
  if (!currentExample.value) return;
  try {
    downloadEmbeddedFormDocument(currentExample.value.name, (part) => models[part]);
  } catch (error) {
    void message.error(String(error));
  }
};

const handleChange = (event: JsonFormsChangeEvent) => {
  state.data = event.data;
  errors.value = event.errors ?? [];
  models.data = stringify(event.data);
};
const unwrapCustomElementDetail = <T>(detail: T | T[]): T =>
  Array.isArray(detail) ? detail[0] : detail;
const handleElementChange = (event: CustomEvent<JsonFormsChangeEvent | JsonFormsChangeEvent[]>) => {
  handleChange(unwrapCustomElementDetail(event.detail));
};
const handleElementAction = async (event: CustomEvent<ActionEvent | ActionEvent[]>) => {
  const actionEvent = unwrapCustomElementDetail(event.detail);
  actionEvent.context.appStore = appStore;
  await currentExample.value?.onHandleAction?.(actionEvent as any);
};
const reloadModel = (key: EditorKey) => {
  models[key] = originals[key];
  void message.info(`Original ${key} loaded`);
};
const readModel = (key: EditorKey) => models[key];

const updateModel = (key: EditorKey, value: string) => {
  models[key] = value;
};

const applyModel = (key: EditorKey) => {
  try {
    const value = parseDemoEditorValue(key, models[key]);
    if (key === 'uischemas') state.uischemas = parseRegistry(value);
    else if (key === 'i18n') state.i18n = { translations: value };
    else state[key] = value;
    void message.success(`${key} updated`);
  } catch (error) {
    void message.error(String(error));
  }
};
const applyExampleAction = (action: any) => {
  const next = action.apply(state);
  if (next) {
    Object.assign(state, {
      ...next,
      uischemas: 'uischemas' in next ? parseRegistry(next.uischemas ?? []) : state.uischemas,
      additionalErrors:
        'additionalErrors' in next ? [...(next.additionalErrors ?? [])] : state.additionalErrors,
    });
  }
  models.data = stringify(state.data);
};
const syncDocumentTheme = (enabled: boolean) => {
  document.documentElement.classList.toggle('app-dark', enabled);
  document.body.classList.toggle('app-dark', enabled);
  document.documentElement.style.colorScheme = enabled ? 'dark' : 'light';
  document.body.style.colorScheme = enabled ? 'dark' : 'light';
};

watch(currentExample, (example) => example && loadExample(example), {
  immediate: true,
});
watch(locale, () => {
  if (currentExample.value) state.i18n = currentExample.value.i18n;
});
watch(layout, () => {
  if (activeTab.value === 'data' && layout.value === 'demo-and-data') {
    activeTab.value = 'demo';
  }
});
watch(dark, syncDocumentTheme, { immediate: true });

onMounted(() => {
  mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
  systemDark.value = mediaQuery?.matches ?? false;
  mediaQuery?.addEventListener('change', (event) => {
    systemDark.value = event.matches;
  });
});
onBeforeUnmount(() => {
  syncDocumentTheme(false);
});

const modeOptions = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];
const validationOptions = [
  { label: 'Validate and show', value: 'ValidateAndShow' },
  { label: 'Validate and hide', value: 'ValidateAndHide' },
  { label: 'No validation', value: 'NoValidation' },
];
const localeOptions = [
  { label: 'English (en)', value: 'en' },
  { label: 'German (de)', value: 'de' },
  { label: 'Bulgarian (bg)', value: 'bg' },
  { label: 'Browser language', value: navigator.language },
];
const layoutOptions = [
  { label: 'Default', value: '' },
  { label: 'Demo and data', value: 'demo-and-data' },
];
</script>
