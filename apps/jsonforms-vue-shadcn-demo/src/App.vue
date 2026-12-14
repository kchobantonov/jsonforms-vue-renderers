<template>
  <div class="app-shell" :class="{ 'app-dark': dark, 'app-rtl': rtl }" :dir="rtl ? 'rtl' : 'ltr'">
    <header class="topbar">
      <button
        class="icon-button"
        type="button"
        aria-label="Toggle navigation"
        title="Toggle navigation"
        @click="sidebarOpen = !sidebarOpen"
      >
        <IconMenu />
      </button>
      <button class="brand" type="button" @click="exampleName = ''">
        <span class="brand-mark"><ShadcnVueLogo /></span>
        <strong>JSON Forms Shadcn Vue</strong>
      </button>
      <div class="topbar-actions">
        <Button variant="ghost" size="sm" @click="formDocumentInput?.click()">Import form</Button>
        <Button v-if="currentExample" variant="ghost" size="sm" @click="exportForm"
          >Export form</Button
        >
        <input
          ref="formDocumentInput"
          type="file"
          accept=".form.json,application/json"
          hidden
          @change="importForm"
        />
        <button
          v-if="!home && currentExample"
          class="icon-button"
          type="button"
          :aria-label="formOnly ? 'Show full app' : 'Show form only'"
          :title="formOnly ? 'Show full app' : 'Show form only'"
          @click="formOnly = !formOnly"
        >
          <IconPanels />
        </button>
        <button
          v-if="!home && currentExample"
          class="icon-button topbar-toggle"
          :class="{ 'topbar-toggle-active': useWebComponent }"
          type="button"
          :aria-label="useWebComponent ? 'Use Vue renderer' : 'Use web component'"
          :aria-pressed="useWebComponent"
          :title="useWebComponent ? 'Use Vue renderer' : 'Use web component'"
          @click="useWebComponent = !useWebComponent"
        >
          <WebComponentLogo
            :animate="useWebComponent"
            :on-surface-color="dark ? '#f9fafb' : '#111827'"
          />
        </button>
        <a
          class="icon-button"
          aria-label="GitHub"
          title="GitHub"
          href="https://github.com/kchobantonov/jsonforms-vue-renderers"
          rel="noopener"
          target="_blank"
        >
          <IconGithub />
        </a>
        <button
          class="icon-button"
          :class="{ 'topbar-toggle-active': themeOpen }"
          type="button"
          aria-label="Customize theme"
          title="Customize theme"
          @click="themeOpen = !themeOpen"
        >
          <IconPalette />
        </button>
        <button
          class="icon-button primary"
          type="button"
          aria-label="Settings"
          title="Settings"
          @click="settingsOpen = true"
        >
          <IconSettings />
        </button>
      </div>
      <div v-if="themeOpen" class="theme-popover">
        <strong>Theme mode</strong>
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
    </header>

    <p v-if="formDocumentError" role="alert">{{ formDocumentError }}</p>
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
        <div class="hero-logo"><ShadcnVueLogo /></div>
        <div>
          <h1>JSON Forms shadcn-vue</h1>
          <p>
            Headless renderer suite for JSON Forms 3.8 with shadcn-vue primitives, advanced layouts,
            templates, actions, and web component support.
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
            <template v-for="tab in allTabs" :key="tab.key">
              <Tooltip v-if="tab.key === 'demo' && errors.length">
                <TooltipTrigger>
                  <button
                    type="button"
                    :class="{ active: activeTab === tab.key }"
                    @click="activeTab = tab.key"
                  >
                    <span>{{ layout === 'demo-and-data' ? 'Demo and Data' : tab.label }}</span>
                    <span class="demo-tab-validation" :aria-label="`${errors.length} errors`">
                      <IconAlertCircle />
                      <span class="demo-tab-validation-badge">{{ errors.length }}</span>
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <div class="demo-validation-tooltip">
                    <strong>Validation Errors</strong>
                    <span
                      v-for="(message, index) in validationMessages"
                      :key="`${message}-${index}`"
                    >
                      {{ message }}
                    </span>
                  </div>
                </TooltipContent>
              </Tooltip>
              <button
                v-else
                type="button"
                :class="{ active: activeTab === tab.key }"
                @click="activeTab = tab.key"
              >
                {{ tab.key === 'demo' && layout === 'demo-and-data' ? 'Demo and Data' : tab.label }}
              </button>
            </template>
          </div>

          <template v-if="activeTab === 'demo'">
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
                  :error="editorErrors.data"
                  @reload="reloadModel('data')"
                  @apply="applyModel('data')"
                />
              </Pane>
            </Splitpanes>
            <div v-else class="panel demo-panel">
              <DemoPanel />
            </div>
          </template>

          <EditorPanel
            v-for="tab in visibleEditorTabs"
            v-show="activeTab === tab.key"
            :key="tab.key"
            :model-value="readModel(tab.key)"
            @update:model-value="updateModel(tab.key, $event)"
            :title="tab.label"
            :dark="dark"
            :error="editorErrors[tab.key]"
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
          <button
            class="icon-button"
            type="button"
            aria-label="Close settings"
            @click="settingsOpen = false"
          >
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
          <label for="layout">Demo layout</label>
          <select id="layout" v-model="layout" class="search">
            <option v-for="option in layoutOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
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
          <label
            ><input v-model="hideRequiredAsterisk" type="checkbox" /> Hide required asterisk</label
          >
          <label
            ><input v-model="showUnfocusedDescription" type="checkbox" /> Show descriptions</label
          >
          <label><input v-model="restrict" type="checkbox" /> Restrict max length/items</label>
          <label><input v-model="trim" type="checkbox" /> Trim text values</label>
          <label
            ><input v-model="breakHorizontal" type="checkbox" /> Break horizontal layouts</label
          >
          <label
            ><input v-model="enableFilterErrorsBeforeTouch" type="checkbox" /> Filter errors before
            touch</label
          >
          <label
            ><input v-model="allowAdditionalPropertiesIfMissing" type="checkbox" /> Allow additional
            properties by default</label
          >
          <label><input v-model="hideCheckboxLabel" type="checkbox" /> Hide checkbox labels</label>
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
import {
  FormContextKey,
  shadcnExtendedCells,
  shadcnExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-shadcn-extended-renderers';
import { shadcnCells, shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jsonforms-vue-shadcn-ui/tooltip';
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
import WebComponentLogo from './assets/WebComponentLogo.vue';
import ShadcnVueLogo from './assets/ShadcnVueLogo.vue';
import { useLocalStorage } from './store/urlState';

const EditorPanel = defineComponent({
  props: {
    title: { type: String, required: true },
    modelValue: { type: String, required: true },
    dark: Boolean,
    error: String,
  },
  emits: ['update:modelValue', 'reload', 'apply'],
  setup(props, { emit }) {
    return () =>
      h('div', { class: 'editor-panel panel' }, [
        h('div', { class: 'editor-heading' }, [
          h('h2', props.title),
          h('div', { class: 'action-row' }, [
            h(
              'button',
              { class: 'button', type: 'button', onClick: () => emit('reload') },
              'Reload',
            ),
            h(
              'button',
              { class: 'button primary', type: 'button', onClick: () => emit('apply') },
              'Apply',
            ),
          ]),
        ]),
        props.error ? h('p', { role: 'alert' }, props.error) : null,
        h(MonacoEditor, {
          modelValue: props.modelValue,
          dark: props.dark,
          'onUpdate:modelValue': (value: string) => emit('update:modelValue', value),
        }),
      ]);
  },
});

const createIcon = (name: string, paths: string[]) =>
  defineComponent({
    name,
    setup() {
      return () =>
        h(
          'svg',
          {
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            focusable: 'false',
            'aria-hidden': 'true',
          },
          paths.map((d) => h('path', { d })),
        );
    },
  });

const IconMenu = createIcon('IconMenu', ['M4 6h16', 'M4 12h16', 'M4 18h16']);
const IconAlertCircle = createIcon('IconAlertCircle', [
  'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  'M12 8v4',
  'M12 16h.01',
]);
const IconPanels = createIcon('IconPanels', ['M3 3h18v18H3z', 'M9 3v18', 'M9 9h12']);
const IconGithub = createIcon('IconGithub', [
  'M9 19c-5 1.5-5-2.5-7-3',
  'M15 22v-3.9a3.4 3.4 0 0 0-1-2.6c3.3-.4 6.8-1.6 6.8-7.3A5.6 5.6 0 0 0 19.3 4a5.2 5.2 0 0 0-.1-3.8s-1.3-.4-4 1.5a13.8 13.8 0 0 0-7.2 0C5.3-.2 4 .2 4 .2A5.2 5.2 0 0 0 3.9 4a5.6 5.6 0 0 0-1.5 4.2c0 5.7 3.5 6.9 6.8 7.3a3.4 3.4 0 0 0-1 2.6V22',
]);
const IconPalette = createIcon('IconPalette', [
  'M12 22a10 10 0 1 1 10-10c0 2.2-1.8 4-4 4h-1.5a2.5 2.5 0 0 0-2.5 2.5A3.5 3.5 0 0 1 10.5 22Z',
  'M7.5 10.5h.01',
  'M10.5 6.5h.01',
  'M15 7.5h.01',
]);
const IconSettings = createIcon('IconSettings', [
  'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  'M19.4 15a1.8 1.8 0 0 0 .4 2l.1.1a2.1 2.1 0 0 1-3 3l-.1-.1a1.8 1.8 0 0 0-2-.4 1.8 1.8 0 0 0-1.1 1.7V22a2.1 2.1 0 0 1-4.2 0v-.2a1.8 1.8 0 0 0-1.1-1.7 1.8 1.8 0 0 0-2 .4l-.1.1a2.1 2.1 0 0 1-3-3l.1-.1a1.8 1.8 0 0 0 .4-2 1.8 1.8 0 0 0-1.7-1.1H2a2.1 2.1 0 0 1 0-4.2h.2a1.8 1.8 0 0 0 1.7-1.1 1.8 1.8 0 0 0-.4-2l-.1-.1a2.1 2.1 0 0 1 3-3l.1.1a1.8 1.8 0 0 0 2 .4 1.8 1.8 0 0 0 1.1-1.7V2a2.1 2.1 0 0 1 4.2 0v.2a1.8 1.8 0 0 0 1.1 1.7 1.8 1.8 0 0 0 2-.4l.1-.1a2.1 2.1 0 0 1 3 3l-.1.1a1.8 1.8 0 0 0-.4 2 1.8 1.8 0 0 0 1.7 1.1H22a2.1 2.1 0 0 1 0 4.2h-.2a1.8 1.8 0 0 0-1.7 1.1Z',
]);

const locale = useLocalStorage<string>('shadcn-example-locale', 'en');
const mode = useLocalStorage<'system' | 'light' | 'dark'>('shadcn-example-mode', 'system');
const systemDark = ref(false);
const rtl = ref(false);
const readonly = useHistoryHashQuery<boolean>('read-only', false);
const formOnly = useHistoryHashQuery<boolean>('form-only', false);
const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
const sidebarOpen = useHistoryHashQuery<boolean>('drawer', true);
const validationMode = ref<ValidationMode>('ValidateAndShow');
const layout = useLocalStorage<'' | 'demo-and-data'>('shadcn-example-layout', '');
const activeTab = useHistoryHashQuery<string>('active-tab', 'demo');
const settingsOpen = ref(false);
const themeOpen = ref(false);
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
const formDocumentError = ref('');
const importedExample = ref<DemoExample>();
const examples = computed(() => [
  ...(importedExample.value ? [importedExample.value] : []),
  ...createDemoExamples(
    'shadcn',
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
const allTabs = computed(() => [{ key: 'demo', label: 'Demo' }, ...visibleEditorTabs.value]);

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
const renderers = markRaw(withConditionalFields([...shadcnRenderers, ...shadcnExtendedRenderers]));
const cells = markRaw([...shadcnExtendedCells, ...shadcnCells]);
const webComponentCustomStyle = `
  .jsonforms-shadcn-webcomponent {
    --jsonforms-shadcn-wc-background: var(--surface);
    --jsonforms-shadcn-wc-surface: var(--surface-card);
    --jsonforms-shadcn-wc-field-background: var(--surface-card);
    --jsonforms-shadcn-wc-text: var(--text);
    --jsonforms-shadcn-wc-label-color: var(--text);
    --jsonforms-shadcn-wc-muted: var(--text-muted);
    --jsonforms-shadcn-wc-muted-background: var(--surface-muted);
    --jsonforms-shadcn-wc-border: var(--border);
    --jsonforms-shadcn-wc-ring: var(--brand);
    --jsonforms-shadcn-wc-primary: var(--brand);
    --jsonforms-shadcn-wc-primary-foreground: #fff;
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
            'jsonforms-vue-shadcn',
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
          h(
            'div',
            { class: 'action-row' },
            (currentExample.value?.actions ?? []).map((action: any) =>
              h(
                'button',
                {
                  key: action.label,
                  class: 'button',
                  type: 'button',
                  onClick: () => applyExampleAction(action),
                },
                action.label,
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
    delete editorErrors[key];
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
  formDocumentError.value = '';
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
    formDocumentError.value = String(error);
  }
};

const exportForm = () => {
  if (!currentExample.value) return;
  formDocumentError.value = '';
  try {
    downloadEmbeddedFormDocument(currentExample.value.name, (part) => models[part]);
  } catch (error) {
    formDocumentError.value = String(error);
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
const editorErrors = reactive<Partial<Record<EditorKey, string>>>({});
const reloadModel = (key: EditorKey) => {
  delete editorErrors[key];
  models[key] = originals[key];
};
const readModel = (key: EditorKey) => models[key];

const updateModel = (key: EditorKey, value: string) => {
  delete editorErrors[key];
  models[key] = value;
};

const applyModel = (key: EditorKey) => {
  try {
    const value = parseDemoEditorValue(key, models[key]);
    if (key === 'uischemas') state.uischemas = parseRegistry(value);
    else if (key === 'i18n') state.i18n = { translations: value };
    else state[key] = value;
    delete editorErrors[key];
  } catch (error) {
    editorErrors[key] = `Unable to apply ${key}. ${String(error)}`;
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
const layoutOptions = [
  { label: 'Default', value: '' },
  { label: 'Demo and data', value: 'demo-and-data' },
];
</script>
