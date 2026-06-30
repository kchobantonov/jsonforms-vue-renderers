<template>
  <ConfigProvider :theme="themeConfig" :direction="rtl ? 'rtl' : 'ltr'">
    <div class="app-shell" :class="{ 'app-dark': dark, 'app-rtl': rtl }" :dir="rtl ? 'rtl' : 'ltr'">
      <header class="topbar">
        <Button type="text" aria-label="Toggle navigation" @click="sidebarOpen = !sidebarOpen">
          Menu
        </Button>
        <button class="brand" type="button" @click="exampleName = ''">
          <span class="brand-mark">A</span>
          <span>
            <strong>JSON Forms</strong>
            <small>Vue · Ant Design</small>
          </span>
        </button>
        <div class="topbar-actions">
          <Button v-if="!home && currentExample" @click="formOnly = !formOnly">
            {{ formOnly ? 'Full App' : 'Form Only' }}
          </Button>
          <Button
            v-if="!home && currentExample"
            :type="useWebComponent ? 'primary' : 'default'"
            :aria-pressed="useWebComponent"
            @click="useWebComponent = !useWebComponent"
          >
            <WebComponentLogo />
            Web Component
          </Button>
          <Button @click="settingsOpen = true">Settings</Button>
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
          <div class="hero-logo">A</div>
          <div>
            <h1>JSON Forms Ant Design Vue</h1>
            <p>
              Renderer suite for JSON Forms 3.8 with Ant Design Vue controls,
              advanced layouts, templates, actions, and web component support.
            </p>
            <Button type="primary" size="large" @click="openExample('main')">
              Open Demo
            </Button>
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
            <TabPane key="demo" :tab="errors.length ? `Demo (${errors.length})` : 'Demo'">
              <div class="panel">
                <div class="jsonform-toolbar">
                  <h2>JSON Forms</h2>
                  <Space wrap>
                    <Button
                      v-for="action in currentExample.actions ?? []"
                      :key="action.label"
                      @click="applyExampleAction(action)"
                    >
                      {{ action.label }}
                    </Button>
                  </Space>
                </div>
                <div class="form-card" :key="currentExample.name">
                  <JsonFormsHost />
                </div>
              </div>
            </TabPane>
            <TabPane v-for="tab in editorTabs" :key="tab.key" :tab="tab.label">
              <EditorPanel
                v-model="models[tab.key]"
                :title="tab.label"
                :dark="dark"
                @reload="reloadModel(tab.key)"
                @apply="applyModel(tab.key)"
              />
            </TabPane>
          </Tabs>
        </section>
      </main>

      <Drawer v-model:open="settingsOpen" title="Settings" placement="right" width="min(30rem, 94vw)">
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
        <div class="settings-section toggles">
          <Checkbox v-model:checked="readonly">Read-only</Checkbox>
          <Checkbox v-model:checked="hideRequiredAsterisk">Hide required asterisk</Checkbox>
          <Checkbox v-model:checked="showUnfocusedDescription">Show descriptions</Checkbox>
          <Checkbox v-model:checked="restrict">Restrict max length/items</Checkbox>
          <Checkbox v-model:checked="useWebComponent">Web component view</Checkbox>
        </div>
      </Drawer>
    </div>
  </ConfigProvider>
</template>

<script setup lang="ts">
import {
  MonacoEditor,
  createDemoExamples,
  createTranslator,
  type DemoExample,
} from '@chobantonov/jsonforms-vue-demo-common';
import { antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import {
  FormContextKey,
  antdvExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-antdv-extended-renderers';
import type {
  JsonFormsUISchemaRegistryEntry,
  ValidationMode,
} from '@jsonforms/core';
import { NOT_APPLICABLE } from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import {
  Button,
  Checkbox,
  ConfigProvider,
  Drawer,
  Input,
  Segmented,
  Select,
  Space,
  Switch,
  TabPane,
  Tabs,
  message,
  theme as antdTheme,
} from 'ant-design-vue';
import {
  computed,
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
import WebComponentLogo from './assets/WebComponentLogo.vue';
import {
  useHistoryHash,
  useHistoryHashQuery,
  useLocalStorage,
} from './store/urlState';

type EditorKey = 'schema' | 'uischema' | 'uischemas' | 'i18n' | 'config' | 'data';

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
const activeTab = useHistoryHashQuery<string>('active-tab', 'demo');
const settingsOpen = ref(false);
const search = ref('');
const exampleName = useHistoryHash('');
const hideRequiredAsterisk = ref(false);
const showUnfocusedDescription = ref(false);
const restrict = ref(false);
const state = shallowReactive<Record<string, any>>({});
const errors = ref<any[]>([]);
let mediaQuery: MediaQueryList | undefined;

const examples = computed(() => createDemoExamples('antdv', () => locale.value));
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

const parseRegistry = (value: unknown): JsonFormsUISchemaRegistryEntry[] => {
  if (!Array.isArray(value)) return [];
  return value.map((entry: any) => ({
    ...entry,
    tester:
      typeof entry.tester === 'string'
        ? Function('NOT_APPLICABLE', `return (${entry.tester})`)(NOT_APPLICABLE)
        : entry.tester,
  }));
};
const translations = computed(
  () => (state.i18n?.translations ?? {}) as Record<string, unknown>,
);
const renderers = markRaw([...antdvRenderers, ...antdvExtendedRenderers]);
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
  },
  readonly: readonly.value,
  validationMode: validationMode.value,
  renderers,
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
    config: jsonFormsProps.value.config,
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
  async fireActionEvent(action, params, element) {
    const event: ActionEvent = {
      action,
      context: formContext.value,
      params: params ? { ...params } : {},
      $el: element,
    };
    await currentExample.value?.onHandleAction?.(event as any);
    await event.callback?.(event);
  },
});
provide(FormContextKey, formContext);

const JsonFormsHost = defineComponent({
  setup() {
    return () =>
      useWebComponent.value
        ? h(
            'jsonforms-vue-antdv',
            {
              data: jsonFormsProps.value.data,
              schema: jsonFormsProps.value.schema,
              uischema: jsonFormsProps.value.uischema,
              uischemas: jsonFormsProps.value.uischemas,
              config: jsonFormsProps.value.config,
              readonly: jsonFormsProps.value.readonly,
              validationMode: jsonFormsProps.value.validationMode,
              locale: locale.value,
              translations: translations.value,
              additionalErrors: jsonFormsProps.value.additionalErrors,
              dark: dark.value,
              mode: mode.value,
              onChange: handleElementChange,
              onHandleAction: handleElementAction,
            },
            [
              h('div', { slot: 'form-header', class: 'webcomponent-form-header' }, [
                h(WebComponentLogo),
              ]),
            ],
          )
        : h(JsonForms, {
            ...jsonFormsProps.value,
            onChange: handleChange,
          });
  },
});

const stringify = (value: unknown) =>
  value === undefined ? '' : JSON.stringify(value, null, 2);
const loadExample = (example: DemoExample) => {
  state.schema = structuredClone(example.schema);
  state.uischema = structuredClone(example.uischema);
  state.uischemas = parseRegistry(structuredClone(example.uischemas ?? []));
  state.config = structuredClone(example.config ?? {});
  state.additionalErrors = structuredClone((example as any).additionalErrors ?? []);
  state.data = structuredClone(example.data);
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
const handleChange = (event: JsonFormsChangeEvent) => {
  state.data = event.data;
  errors.value = event.errors ?? [];
  models.data = stringify(event.data);
};
const unwrapCustomElementDetail = <T,>(detail: T | T[]): T =>
  Array.isArray(detail) ? detail[0] : detail;
const handleElementChange = (
  event: CustomEvent<JsonFormsChangeEvent | JsonFormsChangeEvent[]>,
) => {
  handleChange(unwrapCustomElementDetail(event.detail));
};
const handleElementAction = async (
  event: CustomEvent<ActionEvent | ActionEvent[]>,
) => {
  await currentExample.value?.onHandleAction?.(
    unwrapCustomElementDetail(event.detail) as any,
  );
};
const reloadModel = (key: EditorKey) => {
  models[key] = originals[key];
  void message.info(`Original ${key} loaded`);
};
const applyModel = (key: EditorKey) => {
  try {
    const value = models[key] ? JSON.parse(models[key]) : undefined;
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
      uischemas:
        'uischemas' in next ? parseRegistry(next.uischemas ?? []) : state.uischemas,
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
</script>
