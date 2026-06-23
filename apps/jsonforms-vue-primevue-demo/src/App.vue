<template>
  <div class="app-shell" :class="{ 'app-dark': dark, 'app-rtl': rtl }" :dir="rtl ? 'rtl' : 'ltr'">
    <Toast />

    <header class="topbar">
      <button class="brand" type="button" @click="home = true">
        <span class="brand-mark">JF</span>
        <span>
          <strong>JSON Forms</strong>
          <small>Vue · PrimeVue 4</small>
        </span>
      </button>
      <div class="topbar-actions">
        <Button
          icon="pi pi-github"
          label="Source"
          severity="secondary"
          text
          as="a"
          href="https://github.com/kchobantonov/jsonforms-vue-renderers"
          target="_blank"
        />
        <Button icon="pi pi-cog" label="Settings" @click="settingsOpen = true" />
      </div>
    </header>

    <aside v-if="!formOnly" class="sidebar">
      <IconField>
        <InputIcon class="pi pi-search" />
        <InputText v-model="search" placeholder="Search examples" fluid />
      </IconField>
      <nav>
        <button
          v-for="example in filteredExamples"
          :key="example.name"
          type="button"
          :class="{ active: currentExample?.name === example.name && !home }"
          @click="openExample(example.name)"
        >
          <span>{{ example.label }}</span>
          <i class="pi pi-chevron-right" />
        </button>
      </nav>
    </aside>

    <main :class="{ 'form-only': formOnly }">
      <section v-if="home" class="hero">
        <div class="hero-logo">JF</div>
        <div>
          <p class="eyebrow">JSON Forms Vue renderer set</p>
          <h1>More Forms. Less Code.</h1>
          <p>
            A PrimeVue 4 renderer suite for JSON Forms 3.8 with live schemas,
            validation, localization, templates, actions, and advanced controls.
          </p>
          <Button label="Open Demo" icon="pi pi-arrow-right" icon-pos="right" @click="openExample('main')" />
        </div>
      </section>

      <section v-else-if="currentExample" class="workspace">
        <div v-if="!formOnly" class="workspace-title">
          <div>
            <p class="eyebrow">Interactive example</p>
            <h1>{{ currentExample.label }}</h1>
          </div>
          <div class="action-row">
            <Button
              v-for="action in currentExample.actions ?? []"
              :key="action.label"
              :label="action.label"
              severity="secondary"
              @click="applyExampleAction(action)"
            />
          </div>
        </div>

        <div v-if="formOnly" class="form-card standalone">
          <jsonforms-primevue-element
            v-if="useWebComponent"
            :data.prop="jsonFormsProps.data"
            :schema.prop="jsonFormsProps.schema"
            :uischema.prop="jsonFormsProps.uischema"
            :uischemas.prop="jsonFormsProps.uischemas"
            :config.prop="jsonFormsProps.config"
            :readonly.prop="jsonFormsProps.readonly"
            :validation-mode.prop="jsonFormsProps.validationMode"
            :locale.prop="locale"
            :translations.prop="translations"
            :dark.prop="dark"
            :on-handle-action.prop="handleElementAction"
            @change="handleElementChange"
          />
          <JsonForms
            v-else
            v-bind="jsonFormsProps"
            @change="handleChange"
          />
        </div>

        <Tabs v-else v-model:value="activeTab" class="demo-tabs">
          <TabList>
            <Tab value="demo">
              {{ layout === 'demo-and-data' ? 'Demo and Data' : 'Demo' }}
              <Badge v-if="errors.length" :value="errors.length" severity="danger" />
            </Tab>
            <Tab value="schema">Schema</Tab>
            <Tab value="uischema">UI Schema</Tab>
            <Tab value="uischemas">UI Schemas</Tab>
            <Tab value="i18n">Internationalization</Tab>
            <Tab value="config">Config</Tab>
            <Tab v-if="layout !== 'demo-and-data'" value="data">Data</Tab>
          </TabList>

          <TabPanels>
            <TabPanel value="demo">
              <Splitter v-if="layout === 'demo-and-data'" class="demo-splitter">
                <SplitterPanel :size="72" :min-size="35">
                  <div class="panel">
                    <h2>JSON Forms</h2>
                    <div class="form-card">
                      <jsonforms-primevue-element
                        v-if="useWebComponent"
                        :data.prop="jsonFormsProps.data"
                        :schema.prop="jsonFormsProps.schema"
                        :uischema.prop="jsonFormsProps.uischema"
                        :uischemas.prop="jsonFormsProps.uischemas"
                        :config.prop="jsonFormsProps.config"
                        :readonly.prop="jsonFormsProps.readonly"
                        :validation-mode.prop="jsonFormsProps.validationMode"
                        :locale.prop="locale"
                        :translations.prop="translations"
                        :dark.prop="dark"
                        :on-handle-action.prop="handleElementAction"
                        @change="handleElementChange"
                      />
                      <JsonForms v-else v-bind="jsonFormsProps" @change="handleChange" />
                    </div>
                  </div>
                </SplitterPanel>
                <SplitterPanel :size="28" :min-size="20">
                  <EditorPanel
                    title="Data"
                    v-model="models.data"
                    :dark="dark"
                    @reload="reloadModel('data')"
                    @apply="applyModel('data')"
                  />
                </SplitterPanel>
              </Splitter>
              <div v-else class="panel">
                <h2>JSON Forms</h2>
                <div class="form-card">
                  <jsonforms-primevue-element
                    v-if="useWebComponent"
                    :data.prop="jsonFormsProps.data"
                    :schema.prop="jsonFormsProps.schema"
                    :uischema.prop="jsonFormsProps.uischema"
                    :uischemas.prop="jsonFormsProps.uischemas"
                    :config.prop="jsonFormsProps.config"
                    :readonly.prop="jsonFormsProps.readonly"
                    :validation-mode.prop="jsonFormsProps.validationMode"
                    :locale.prop="locale"
                    :translations.prop="translations"
                    :dark.prop="dark"
                    :on-handle-action.prop="handleElementAction"
                    @change="handleElementChange"
                  />
                  <JsonForms v-else v-bind="jsonFormsProps" @change="handleChange" />
                </div>
              </div>
            </TabPanel>

            <TabPanel
              v-for="tab in editorTabs"
              :key="tab.key"
              :value="tab.key"
            >
              <EditorPanel
                :title="tab.label"
                v-model="models[tab.key]"
                :dark="dark"
                @reload="reloadModel(tab.key)"
                @apply="applyModel(tab.key)"
              />
            </TabPanel>
          </TabPanels>
        </Tabs>
      </section>
    </main>

    <Drawer v-model:visible="settingsOpen" header="Settings" position="right" class="settings">
      <div class="settings-section">
        <label>Mode</label>
        <SelectButton v-model="mode" :options="modeOptions" option-label="label" option-value="value" />
      </div>
      <div class="settings-section">
        <label>Direction</label>
        <SelectButton v-model="rtl" :options="directionOptions" option-label="label" option-value="value" />
      </div>
      <div class="settings-section">
        <label for="validation">Validation</label>
        <Select id="validation" v-model="validationMode" :options="validationOptions" option-label="label" option-value="value" fluid />
      </div>
      <div class="settings-section">
        <label for="locale">Locale</label>
        <Select id="locale" v-model="locale" :options="localeOptions" option-label="label" option-value="value" fluid />
      </div>
      <div class="settings-section">
        <label for="layout">Demo layout</label>
        <Select id="layout" v-model="layout" :options="layoutOptions" option-label="label" option-value="value" fluid />
      </div>
      <div class="settings-section toggles">
        <label v-for="option in toggleOptions" :key="option.key">
          <ToggleSwitch v-model="option.model.value" />
          <span><strong>{{ option.label }}</strong><small>{{ option.description }}</small></span>
        </label>
      </div>
    </Drawer>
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
  primeVueExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import type {
  JsonFormsUISchemaRegistryEntry,
  ValidationMode,
} from '@jsonforms/core';
import { NOT_APPLICABLE } from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import Badge from 'primevue/badge';
import Button from 'primevue/button';
import Drawer from 'primevue/drawer';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import SelectButton from 'primevue/selectbutton';
import Splitter from 'primevue/splitter';
import SplitterPanel from 'primevue/splitterpanel';
import Tab from 'primevue/tab';
import TabList from 'primevue/tablist';
import TabPanel from 'primevue/tabpanel';
import TabPanels from 'primevue/tabpanels';
import Tabs from 'primevue/tabs';
import Toast from 'primevue/toast';
import ToggleSwitch from 'primevue/toggleswitch';
import { useToast } from 'primevue/usetoast';
import {
  computed,
  defineComponent,
  h,
  provide,
  reactive,
  ref,
  watch,
  type PropType,
} from 'vue';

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
            h(Button, {
              icon: 'pi pi-refresh',
              severity: 'secondary',
              text: true,
              title: 'Reload original',
              onClick: () => emit('reload'),
            }),
            h(Button, {
              icon: 'pi pi-save',
              title: 'Apply changes',
              onClick: () => emit('apply'),
            }),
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

const toast = useToast();
const locale = ref('en');
const mode = ref<'system' | 'light' | 'dark'>('system');
const rtl = ref(false);
const readonly = ref(false);
const formOnly = ref(false);
const useWebComponent = ref(false);
const hideRequiredAsterisk = ref(false);
const showUnfocusedDescription = ref(false);
const restrict = ref(false);
const collapseNewItems = ref(false);
const hideArraySummaryValidation = ref(false);
const initCollapsed = ref(false);
const hideAvatar = ref(false);
const enableFilterErrorsBeforeTouch = ref(false);
const validationMode = ref<ValidationMode>('ValidateAndShow');
const layout = ref<'' | 'demo-and-data'>('');
const activeTab = ref('demo');
const settingsOpen = ref(false);
const search = ref('');
const home = ref(true);
const currentName = ref('main');
const state = reactive<Record<string, any>>({});
const errors = ref<any[]>([]);
const examples = computed(() =>
  createDemoExamples('primevue', () => locale.value),
);
const currentExample = computed(() => examples.value.find((item) => item.name === currentName.value));
const filteredExamples = computed(() => {
  const needle = search.value.trim().toLowerCase();
  return needle
    ? examples.value.filter((item) => item.label.toLowerCase().includes(needle))
    : examples.value;
});
const dark = computed(() => {
  if (mode.value === 'dark') return true;
  if (mode.value === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
});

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
const jsonFormsProps = computed(() => ({
  data: state.data,
  schema: state.schema,
  uischema: state.uischema,
  uischemas: state.uischemas,
  config: {
    ...(state.config ?? {}),
    hideRequiredAsterisk: hideRequiredAsterisk.value,
    showUnfocusedDescription: showUnfocusedDescription.value,
    restrict: restrict.value,
    collapseNewItems: collapseNewItems.value,
    hideArraySummaryValidation: hideArraySummaryValidation.value,
    initCollapsed: initCollapsed.value,
    hideAvatar: hideAvatar.value,
    enableFilterErrorsBeforeTouch: enableFilterErrorsBeforeTouch.value,
  },
  readonly: readonly.value,
  validationMode: validationMode.value,
  renderers: primeVueExtendedRenderers,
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
const formModeOverride = ref<'light' | 'dark'>();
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
  getFormModeOverride: () => formModeOverride.value,
  setFormModeOverride: (value: 'light' | 'dark') => {
    formModeOverride.value = value;
  },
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

const stringify = (value: unknown) =>
  value === undefined ? '' : JSON.stringify(value, null, 2);
const loadExample = (example: DemoExample) => {
  state.schema = structuredClone(example.schema);
  state.uischema = structuredClone(example.uischema);
  state.uischemas = parseRegistry(structuredClone(example.uischemas ?? []));
  state.config = structuredClone(example.config ?? {});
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
  activeTab.value = 'demo';
};
const openExample = (name: string) => {
  currentName.value = name;
  const example = examples.value.find((item) => item.name === name);
  if (example) loadExample(example);
  home.value = false;
};
const handleChange = (event: JsonFormsChangeEvent) => {
  state.data = event.data;
  errors.value = event.errors ?? [];
  models.data = stringify(event.data);
};
const handleElementChange = (event: CustomEvent<[JsonFormsChangeEvent]>) => {
  handleChange(event.detail[0]);
};
const handleElementAction = async (event: ActionEvent) => {
  await currentExample.value?.onHandleAction?.(event as any);
};
const reloadModel = (key: EditorKey) => {
  models[key] = originals[key];
  toast.add({ severity: 'info', summary: 'Reloaded', detail: `Original ${key} loaded`, life: 2200 });
};
const applyModel = (key: EditorKey) => {
  try {
    const value = models[key] ? JSON.parse(models[key]) : undefined;
    if (key === 'uischemas') state.uischemas = parseRegistry(value);
    else if (key === 'i18n') {
      state.i18n = { translations: value };
    } else state[key] = value;
    toast.add({ severity: 'success', summary: 'Applied', detail: `${key} updated`, life: 2200 });
  } catch (error) {
    toast.add({ severity: 'error', summary: 'Invalid JSON', detail: String(error), life: 4000 });
  }
};
const applyExampleAction = (action: any) => {
  const next = action.apply({ ...state });
  if (next) Object.assign(state, next);
  models.data = stringify(state.data);
};

watch(currentExample, (example) => {
  if (!home.value && example) loadExample(example);
});
watch(locale, () => {
  if (currentExample.value) state.i18n = currentExample.value.i18n;
});

const modeOptions = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];
const directionOptions = [
  { label: 'LTR', value: false },
  { label: 'RTL', value: true },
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
const toggleOptions = [
  { key: 'required', label: 'Hide required asterisk', description: 'Hide asterisks in required labels', model: hideRequiredAsterisk },
  { key: 'description', label: 'Show unfocused description', description: 'Keep descriptions visible', model: showUnfocusedDescription },
  { key: 'restrict', label: 'Restrict', description: 'Restrict strings to maxLength', model: restrict },
  { key: 'readonly', label: 'Read-only', description: 'Disable all controls', model: readonly },
  { key: 'collapse-new', label: 'Collapse new array items', description: 'Keep newly added items closed', model: collapseNewItems },
  { key: 'array-errors', label: 'Hide array summary validation', description: 'Hide array validation summaries', model: hideArraySummaryValidation },
  { key: 'collapsed', label: 'Collapse arrays initially', description: 'Start arrays collapsed', model: initCollapsed },
  { key: 'avatar', label: 'Hide array item avatar', description: 'Hide array index avatars', model: hideAvatar },
  { key: 'touch', label: 'Filter errors before touch', description: 'Delay field errors until interaction', model: enableFilterErrorsBeforeTouch },
  { key: 'form-only', label: 'Form only', description: 'Hide the demo chrome', model: formOnly },
  { key: 'web-component', label: 'Web component view', description: 'Render JSON Forms inside a Vue custom element', model: useWebComponent },
];

loadExample(examples.value.find((item) => item.name === 'main')!);
</script>
