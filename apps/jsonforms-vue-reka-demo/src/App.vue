<template>
  <div class="app-shell" :class="{ 'app-dark': dark, 'app-rtl': rtl }" :dir="rtl ? 'rtl' : 'ltr'">
    <header class="topbar">
      <button class="icon-button" type="button" aria-label="Toggle navigation" @click="sidebarOpen = !sidebarOpen">
        ☰
      </button>
      <button class="brand" type="button" @click="exampleName = ''">
        <span class="brand-mark">
          <img :src="rekaLogo" alt="" />
        </span>
        <span>
          <strong>JSON Forms</strong>
          <small>Vue · Reka UI</small>
        </span>
      </button>
      <div class="topbar-actions">
        <button v-if="!home && currentExample" class="button" type="button" @click="formOnly = !formOnly">
          {{ formOnly ? 'Full App' : 'Form Only' }}
        </button>
        <button
          v-if="!home && currentExample"
          class="button"
          :class="{ primary: useWebComponent }"
          type="button"
          :aria-pressed="useWebComponent"
          @click="useWebComponent = !useWebComponent"
        >
          <WebComponentLogo />
          Web Component
        </button>
        <button class="button primary" type="button" @click="settingsOpen = true">Settings</button>
      </div>
    </header>

    <aside v-if="!formOnly && sidebarOpen" class="sidebar">
      <input v-model="search" class="search" placeholder="Search examples" />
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
        <div class="hero-logo">
          <img :src="rekaLogo" alt="Reka UI logo" />
        </div>
        <div>
          <h1>JSON Forms Reka UI</h1>
          <p>
            Headless renderer suite for JSON Forms 3.8 with Reka UI primitives,
            advanced layouts, templates, actions, and web component support.
          </p>
          <button class="button primary large" type="button" @click="openExample('main')">
            Open Demo
          </button>
        </div>
      </section>

      <section v-else-if="currentExample" class="workspace">
        <div v-if="!formOnly" class="workspace-title">
          <h1>{{ currentExample.label }}</h1>
        </div>

        <div v-if="formOnly" class="form-card standalone" :key="currentExample.name">
          <JsonFormsHost />
        </div>

        <div v-else class="demo-tabs">
          <div class="tabs-list">
            <button
              v-for="tab in allTabs"
              :key="tab.key"
              type="button"
              :class="{ active: activeTab === tab.key }"
              @click="activeTab = tab.key"
            >
              {{ tab.key === 'demo' && errors.length ? `Demo (${errors.length})` : tab.label }}
            </button>
          </div>

          <div v-if="activeTab === 'demo'" class="panel">
            <div class="jsonform-toolbar">
              <h2>JSON Forms</h2>
              <div class="action-row">
                <button
                  v-for="action in currentExample.actions ?? []"
                  :key="action.label"
                  class="button"
                  type="button"
                  @click="applyExampleAction(action)"
                >
                  {{ action.label }}
                </button>
              </div>
            </div>
            <div class="form-card" :key="currentExample.name">
              <JsonFormsHost />
            </div>
          </div>

          <EditorPanel
            v-for="tab in editorTabs"
            v-show="activeTab === tab.key"
            :key="tab.key"
            v-model="models[tab.key]"
            :title="tab.label"
            :dark="dark"
            @reload="reloadModel(tab.key)"
            @apply="applyModel(tab.key)"
          />
        </div>
      </section>
    </main>

    <div v-if="settingsOpen" class="drawer-backdrop" @click.self="settingsOpen = false">
      <aside class="settings-drawer">
        <div class="drawer-heading">
          <h2>Settings</h2>
          <button class="icon-button" type="button" aria-label="Close settings" @click="settingsOpen = false">
            ×
          </button>
        </div>
        <div class="settings-section">
          <label>Mode</label>
          <div class="segmented">
            <button
              v-for="option in modeOptions"
              :key="option.value"
              type="button"
              :class="{ active: mode === option.value }"
              @click="mode = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
        <div class="settings-section">
          <label>
            <input v-model="rtl" type="checkbox" />
            RTL direction
          </label>
        </div>
        <div class="settings-section">
          <label for="locale">Locale</label>
          <select id="locale" v-model="locale" class="search">
            <option v-for="option in localeOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>
        <div class="settings-section">
          <label for="validation">Validation</label>
          <select id="validation" v-model="validationMode" class="search">
            <option v-for="option in validationOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>
        <div class="settings-section toggles">
          <label><input v-model="readonly" type="checkbox" /> Read-only</label>
          <label><input v-model="hideRequiredAsterisk" type="checkbox" /> Hide required asterisk</label>
          <label><input v-model="showUnfocusedDescription" type="checkbox" /> Show descriptions</label>
          <label><input v-model="restrict" type="checkbox" /> Restrict max length/items</label>
          <label><input v-model="trim" type="checkbox" /> Trim text values</label>
          <label><input v-model="enableFilterErrorsBeforeTouch" type="checkbox" /> Filter errors before touch</label>
          <label><input v-model="allowAdditionalPropertiesIfMissing" type="checkbox" /> Allow additional properties by default</label>
          <label><input v-model="hideCheckboxLabel" type="checkbox" /> Hide checkbox labels</label>
          <label><input v-model="useWebComponent" type="checkbox" /> Web component view</label>
        </div>
        <div class="settings-section">
          <label for="filter-error-keywords">Filtered error keywords</label>
          <input
            id="filter-error-keywords"
            v-model="filterErrorKeywordsBeforeTouch"
            class="search"
            :disabled="!enableFilterErrorsBeforeTouch"
            placeholder="required, minLength, pattern"
          />
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  MonacoEditor,
  createDemoExamples,
  createTranslator,
  type DemoExample,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  FormContextKey,
  rekaExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-reka-extended-renderers';
import { rekaRenderers } from '@chobantonov/jsonforms-vue-reka-renderers';
import type {
  JsonFormsUISchemaRegistryEntry,
  ValidationMode,
} from '@jsonforms/core';
import { NOT_APPLICABLE } from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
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
import rekaLogo from './assets/reka-logo.svg';
import WebComponentLogo from './assets/WebComponentLogo.vue';
import {
  useHistoryHash,
  useHistoryHashQuery,
  useLocalStorage,
} from './store/urlState';

type EditorKey = 'schema' | 'uischema' | 'uischemas' | 'i18n' | 'config' | 'data';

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
          h('div', { class: 'action-row' }, [
            h('button', { class: 'button', type: 'button', onClick: () => emit('reload') }, () => 'Reload'),
            h('button', { class: 'button primary', type: 'button', onClick: () => emit('apply') }, () => 'Apply'),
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

const locale = useLocalStorage<string>('reka-example-locale', 'en');
const mode = useLocalStorage<'system' | 'light' | 'dark'>('reka-example-mode', 'system');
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
const trim = ref(false);
const enableFilterErrorsBeforeTouch = ref(false);
const filterErrorKeywordsBeforeTouch = ref('required');
const allowAdditionalPropertiesIfMissing = ref(false);
const hideCheckboxLabel = ref(false);
const state = shallowReactive<Record<string, any>>({});
const errors = ref<any[]>([]);
let mediaQuery: MediaQueryList | undefined;

const examples = computed(() => createDemoExamples('reka', () => locale.value));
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
const allTabs = [{ key: 'demo', label: 'Demo' }, ...editorTabs];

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
const renderers = markRaw([...rekaRenderers, ...rekaExtendedRenderers]);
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
    enableFilterErrorsBeforeTouch: enableFilterErrorsBeforeTouch.value,
    filterErrorKeywordsBeforeTouch: filterErrorKeywords.value,
    allowAdditionalPropertiesIfMissing: allowAdditionalPropertiesIfMissing.value,
    hideCheckboxLabel: hideCheckboxLabel.value,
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
            'jsonforms-vue-reka',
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
};
const applyModel = (key: EditorKey) => {
  const value = models[key] ? JSON.parse(models[key]) : undefined;
  if (key === 'uischemas') state.uischemas = parseRegistry(value);
  else if (key === 'i18n') state.i18n = { translations: value };
  else state[key] = value;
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
] as const;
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
