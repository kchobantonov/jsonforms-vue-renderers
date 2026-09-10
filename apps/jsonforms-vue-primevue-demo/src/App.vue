<template>
  <div class="app-shell" :class="{ 'app-dark': dark, 'app-rtl': rtl }" :dir="rtl ? 'rtl' : 'ltr'">
    <Toast />

    <header class="topbar">
      <Button
        icon="pi pi-bars"
        aria-label="Toggle navigation"
        title="Toggle navigation"
        severity="secondary"
        text
        rounded
        @click="sidebarOpen = !sidebarOpen"
      />
      <button class="brand" type="button" @click="exampleName = ''">
        <span class="brand-mark"><PrimeVueLogo /></span>
        <span>
          <strong>JSON Forms</strong>
          <small>Vue · PrimeVue 4</small>
        </span>
      </button>
      <div class="topbar-actions">
        <Button
          v-if="!home && currentExample"
          :icon="formOnly ? 'pi pi-eye' : 'pi pi-eye-slash'"
          :aria-label="formOnly ? 'Show full app' : 'Show form only'"
          :title="formOnly ? 'Show full app' : 'Show form only'"
          severity="secondary"
          text
          rounded
          @click="formOnly = !formOnly"
        />
        <Button
          v-if="!home && currentExample"
          :aria-label="useWebComponent ? 'Do not use web component' : 'Use web component'"
          :title="useWebComponent ? 'Do not use web component' : 'Use web component'"
          :severity="useWebComponent ? 'primary' : 'secondary'"
          :aria-pressed="useWebComponent"
          :class="{ 'webcomponent-toggle-active': useWebComponent }"
          text
          rounded
          @click="useWebComponent = !useWebComponent"
        >
          <template #icon="slotProps">
            <WebComponentLogo
              :class="slotProps.class"
              :animate="useWebComponent"
              :on-surface-color="dark ? '#f9fafb' : '#111827'"
              height="1.25rem"
              width="1.25rem"
            />
          </template>
        </Button>
        <Button
          icon="pi pi-github"
          aria-label="Source"
          title="Source"
          severity="secondary"
          text
          rounded
          as="a"
          href="https://github.com/kchobantonov/jsonforms-vue-renderers"
          target="_blank"
        />
        <Button
          icon="pi pi-palette"
          aria-label="Theme"
          title="Theme"
          severity="secondary"
          text
          rounded
          @click="toggleThemePopover"
        />
        <Button
          icon="pi pi-cog"
          aria-label="Settings"
          title="Settings"
          rounded
          @click="settingsOpen = true"
        />
      </div>
      <Popover ref="themePopover" class="theme-popover">
        <div class="theme-popover-content">
          <label>Mode</label>
          <SelectButton
            v-model="mode"
            :options="modeOptions"
            option-label="label"
            option-value="value"
          />
          <label for="topbar-theme">Theme</label>
          <Select
            id="topbar-theme"
            v-model="themeName"
            :options="themeOptions"
            option-label="label"
            option-value="value"
            fluid
          />
        </div>
      </Popover>
    </header>

    <aside v-if="!formOnly && sidebarOpen" class="sidebar">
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

    <main :class="{ 'form-only': formOnly, 'no-sidebar': !sidebarOpen || formOnly }">
      <section v-if="home" class="hero">
        <div class="hero-logo"><PrimeVueLogo /></div>
        <div>
          <h1>More Forms. Less Code.</h1>
          <p>
            A PrimeVue 4 renderer suite for JSON Forms 3.8 with live schemas, validation,
            localization, templates, actions, and advanced controls.
          </p>
          <Button
            label="Open Demo"
            icon="pi pi-arrow-right"
            icon-pos="right"
            @click="openExample('main')"
          />
        </div>
      </section>

      <section v-else-if="currentExample" class="workspace">
        <div v-if="!formOnly" class="workspace-title">
          <div>
            <h1>{{ currentExample.label }}</h1>
          </div>
        </div>

        <div v-if="formOnly" class="form-card standalone" :key="currentExample?.name">
          <jsonforms-vue-primevue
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
            :additional-errors.prop="jsonFormsProps.additionalErrors"
            :custom-style.prop="webComponentCustomStyle"
            :dark.prop="dark"
            :mode.prop="mode"
            :rtl.prop="rtl"
            :primevue-options.prop="{ theme: { preset: themePresets[themeName] } }"
            @change="handleElementChange"
            @handle-action="handleElementAction"
          >
            <div slot="form-header" class="webcomponent-form-header">
              <span
                v-tooltip.bottom="webComponentModeTooltip"
                class="webcomponent-slot-icon"
                tabindex="0"
                :aria-label="webComponentModeTooltip"
              >
                <WebComponentLogo height="1.5rem" width="1.5rem" />
              </span>
            </div>
          </jsonforms-vue-primevue>
          <JsonForms v-else v-bind="jsonFormsProps" @change="handleChange" />
        </div>

        <Tabs v-else v-model:value="activeTab" class="demo-tabs">
          <TabList>
            <Tab value="demo">
              {{ layout === 'demo-and-data' ? 'Demo and Data' : 'Demo' }}
              <span
                v-if="errors.length"
                v-tooltip.bottom="validationTooltipText"
                class="demo-tab-validation"
                tabindex="0"
                :aria-label="`${errors.length} validation errors`"
              >
                <i class="pi pi-exclamation-circle demo-tab-validation-icon" aria-hidden="true"></i>
                <span class="demo-tab-validation-badge" aria-hidden="true">
                  {{ errors.length }}
                </span>
              </span>
            </Tab>
            <Tab value="schema" class="demo-tabs-editor-start">Schema</Tab>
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
                    <div class="jsonform-toolbar">
                      <h2>JSON Forms</h2>
                      <div class="action-row">
                        <Button
                          v-for="action in currentExample.actions ?? []"
                          :key="action.label"
                          :label="action.label"
                          severity="secondary"
                          size="small"
                          @click="applyExampleAction(action)"
                        />
                      </div>
                    </div>
                    <div class="form-card" :key="currentExample?.name">
                      <jsonforms-vue-primevue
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
                        :additional-errors.prop="jsonFormsProps.additionalErrors"
                        :custom-style.prop="webComponentCustomStyle"
                        :dark.prop="dark"
                        :mode.prop="mode"
                        :rtl.prop="rtl"
                        :primevue-options.prop="{ theme: { preset: themePresets[themeName] } }"
                        @change="handleElementChange"
                        @handle-action="handleElementAction"
                      >
                        <div slot="form-header" class="webcomponent-form-header">
                          <span
                            v-tooltip.bottom="webComponentModeTooltip"
                            class="webcomponent-slot-icon"
                            tabindex="0"
                            :aria-label="webComponentModeTooltip"
                          >
                            <WebComponentLogo height="1.5rem" width="1.5rem" />
                          </span>
                        </div>
                      </jsonforms-vue-primevue>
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
                <div class="jsonform-toolbar">
                  <h2>JSON Forms</h2>
                  <div class="action-row">
                    <Button
                      v-for="action in currentExample.actions ?? []"
                      :key="action.label"
                      :label="action.label"
                      severity="secondary"
                      size="small"
                      @click="applyExampleAction(action)"
                    />
                  </div>
                </div>
                <div class="form-card" :key="currentExample?.name">
                  <jsonforms-vue-primevue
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
                    :additional-errors.prop="jsonFormsProps.additionalErrors"
                    :custom-style.prop="webComponentCustomStyle"
                    :dark.prop="dark"
                    :mode.prop="mode"
                    :rtl.prop="rtl"
                    :primevue-options.prop="{ theme: { preset: themePresets[themeName] } }"
                    @change="handleElementChange"
                    @handle-action="handleElementAction"
                  >
                    <div slot="form-header" class="webcomponent-form-header">
                      <span
                        v-tooltip.bottom="webComponentModeTooltip"
                        class="webcomponent-slot-icon"
                        tabindex="0"
                        :aria-label="webComponentModeTooltip"
                      >
                        <WebComponentLogo height="1.5rem" width="1.5rem" />
                      </span>
                    </div>
                  </jsonforms-vue-primevue>
                  <JsonForms v-else v-bind="jsonFormsProps" @change="handleChange" />
                </div>
              </div>
            </TabPanel>

            <TabPanel v-for="tab in editorTabs" :key="tab.key" :value="tab.key">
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
        <SelectButton
          v-model="mode"
          :options="modeOptions"
          option-label="label"
          option-value="value"
        />
      </div>
      <div class="settings-section">
        <label for="theme">Theme</label>
        <Select
          id="theme"
          v-model="themeName"
          :options="themeOptions"
          option-label="label"
          option-value="value"
          fluid
        />
      </div>
      <div class="settings-section">
        <label>Direction</label>
        <SelectButton
          v-model="rtl"
          :options="directionOptions"
          option-label="label"
          option-value="value"
        />
      </div>
      <div class="settings-section">
        <label for="validation">Validation</label>
        <Select
          id="validation"
          v-model="validationMode"
          :options="validationOptions"
          option-label="label"
          option-value="value"
          fluid
        />
      </div>
      <div class="settings-section">
        <label for="locale">Locale</label>
        <Select
          id="locale"
          v-model="locale"
          :options="localeOptions"
          option-label="label"
          option-value="value"
          fluid
        />
      </div>
      <div class="settings-section">
        <label for="layout">Demo layout</label>
        <Select
          id="layout"
          v-model="layout"
          :options="layoutOptions"
          option-label="label"
          option-value="value"
          fluid
        />
      </div>
      <div class="settings-section toggles">
        <label v-for="option in toggleOptions" :key="option.key">
          <ToggleSwitch v-model="option.model.value" />
          <span
            ><strong>{{ option.label }}</strong
            ><small>{{ option.description }}</small></span
          >
        </label>
      </div>
      <div class="settings-section">
        <label for="filter-error-keywords">Filtered error keywords</label>
        <InputText
          id="filter-error-keywords"
          v-model="filterErrorKeywordsBeforeTouch"
          :disabled="!enableFilterErrorsBeforeTouch"
          placeholder="required, minLength, pattern"
          fluid
        />
      </div>
    </Drawer>
  </div>
</template>

<script setup lang="ts">
import {
  MonacoEditor,
  cloneDemoValue,
  createDemoExamples,
  createTranslator,
  formatValidationErrors,
  type DemoExample,
} from '@chobantonov/jsonforms-vue-demo-common';
import { usePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import Lara from '@primeuix/themes/lara';
import Material from '@primeuix/themes/material';
import Nora from '@primeuix/themes/nora';
import {
  extendedPrimeVueRenderers,
  primeVueCells,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import {
  FormContextKey,
  primeVueExtendedCells,
  primeVueExtendedRenderers,
  type ActionEvent,
  type FormContext,
} from '@chobantonov/jsonforms-vue-primevue-extended-renderers';
import type { JsonFormsUISchemaRegistryEntry, ValidationMode } from '@jsonforms/core';
import { NOT_APPLICABLE } from '@jsonforms/core';
import { JsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import Button from 'primevue/button';
import Drawer from 'primevue/drawer';
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';
import Popover from 'primevue/popover';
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
import vTooltip from 'primevue/tooltip';
import { useToast } from 'primevue/usetoast';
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
import { useHistoryHash, useHistoryHashQuery, useLocalStorage } from './store/urlState';

type EditorKey = 'schema' | 'uischema' | 'uischemas' | 'i18n' | 'config' | 'data';
type PrimeVueLogoPath = {
  d: string;
  fillRule?: 'evenodd';
  clipRule?: 'evenodd';
};

const primeVueLogoPaths: PrimeVueLogoPath[] = [
  {
    d: 'M14.65 11.0645L13.1283 10.7253L14.3119 12.4216V17.6803L18.3698 14.2876V8.52002L16.5099 9.19856L14.65 11.0645Z',
  },
  {
    d: 'M5.18078 11.0645L6.70251 10.7253L5.51894 12.4216V17.6803L1.46098 14.2876V8.52002L3.32088 9.19856L5.18078 11.0645Z',
  },
  {
    d: 'M6.02649 12.7634L7.37914 10.7278L8.22455 11.2367H11.6062L12.4516 10.7278L13.8042 12.7634V20.397L12.7898 21.9237L11.6062 23.1111H8.22455L7.04098 21.9237L6.02649 20.397V12.7634Z',
    fillRule: 'evenodd',
    clipRule: 'evenodd',
  },
  { d: 'M14.311 20.9058L16.5091 18.7005V16.4952L14.311 18.3612V20.9058Z' },
  { d: 'M5.51868 20.9058L3.32062 18.7005V16.4952L5.51868 18.3612V20.9058Z' },
  {
    d: 'M9.578 0.888672H7.7177L6.36505 4.11174L8.56311 10.5579H11.4375L13.4665 4.11174L12.1138 0.888672H10.2543V10.5578H9.578V0.888672Z',
    fillRule: 'evenodd',
    clipRule: 'evenodd',
  },
  {
    d: 'M8.56283 10.5575L1.29232 7.84329L0.277832 3.60242L6.53385 4.11132L8.73191 10.5575H8.56283Z',
  },
  {
    d: 'M11.4372 10.5575L18.7077 7.84329L19.7222 3.60242L13.2971 4.11132L11.2681 10.5575H11.4372Z',
  },
  { d: 'M13.8041 3.60283L17.3548 3.26356L14.9876 0.888672H12.6205L13.8041 3.60283Z' },
  { d: 'M6.02676 3.60283L2.47604 3.26356L4.84318 0.888672H7.21033L6.02676 3.60283Z' },
];

const PrimeVueLogo = defineComponent({
  name: 'PrimeVueLogo',
  setup() {
    return () =>
      h(
        'svg',
        {
          width: 20,
          height: 24,
          viewBox: '0 0 20 24',
          fill: 'none',
          xmlns: 'http://www.w3.org/2000/svg',
          focusable: 'false',
          'aria-hidden': 'true',
        },
        primeVueLogoPaths.map((path) =>
          h('path', {
            d: path.d,
            fill: 'var(--p-primary-color)',
            'fill-rule': path.fillRule,
            'clip-rule': path.clipRule,
          }),
        ),
      );
  },
});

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
const webComponentModeTooltip = 'Form is displayed in webcomponent mode';
const webComponentCustomStyle = `
  .jsonforms-primevue-webcomponent {
    background: var(--surface-card);
  }
`;
const locale = useLocalStorage<string>('primevue-example-locale', 'en');
const mode = useLocalStorage<'system' | 'light' | 'dark'>('primevue-example-mode', 'system');
const systemDark = ref(false);
const themeName = useLocalStorage<'aura' | 'lara' | 'material' | 'nora'>(
  'primevue-example-theme',
  'aura',
);
const rtl = ref(false);
const readonly = useHistoryHashQuery<boolean>('read-only', false);
const formOnly = useHistoryHashQuery<boolean>('form-only', false);
const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
const sidebarOpen = useHistoryHashQuery<boolean>('drawer', true);
const themePopover = ref<InstanceType<typeof Popover> | null>(null);
const hideRequiredAsterisk = ref(true);
const showUnfocusedDescription = ref(false);
const restrict = ref(true);
const trim = ref(false);
const breakHorizontal = ref(false);
const collapseNewItems = ref(false);
const hideArraySummaryValidation = ref(false);
const initCollapsed = ref(false);
const hideAvatar = ref(false);
const enableFilterErrorsBeforeTouch = ref(false);
const filterErrorKeywordsBeforeTouch = ref('required');
const allowAdditionalPropertiesIfMissing = ref(false);
const hideCheckboxLabel = ref(false);
const validationMode = ref<ValidationMode>('ValidateAndShow');
const layout = useLocalStorage<'' | 'demo-and-data'>('primevue-example-layout', '');
const activeTab = useHistoryHashQuery<string>('active-tab', 'demo');
const settingsOpen = ref(false);
const search = ref('');
const exampleName = useHistoryHash('');
// shallowReactive (not reactive) so the schema/uischema/data objects are not
// turned into deep reactive proxies. Matching the vuetify demo, this avoids
// deep-reactivity cascades while JSON Forms compiles the schema (which, with
// the additional-properties example, surfaced as Ajv "Identifier already
// declared" errors when switching examples).
const state = shallowReactive<Record<string, any>>({});
const errors = ref<any[]>([]);
const validationMessages = computed(() => formatValidationErrors(errors.value));
const validationTooltipText = computed(() =>
  ['Validation Errors', ...validationMessages.value].join('\n'),
);
const examples = computed(() => createDemoExamples('primevue', () => locale.value));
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
let mediaQuery: MediaQueryList | undefined;

const syncDocumentTheme = (enabled: boolean) => {
  document.documentElement.classList.toggle('app-dark', enabled);
  document.body.classList.toggle('app-dark', enabled);
  document.documentElement.style.colorScheme = enabled ? 'dark' : 'light';
  document.body.style.colorScheme = enabled ? 'dark' : 'light';
};

const handleSystemThemeChange = (event: MediaQueryListEvent) => {
  systemDark.value = event.matches;
};

const toggleThemePopover = (event: Event) => {
  themePopover.value?.toggle(event);
};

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
const translations = computed(() => (state.i18n?.translations ?? {}) as Record<string, unknown>);
// markRaw so Vue does not wrap the renderer component objects in reactive
// proxies (avoids "Vue received a Component that was made a reactive object"
// warnings, matching the vuetify demo).
const renderers = markRaw([...extendedPrimeVueRenderers, ...primeVueExtendedRenderers]);
const cells = markRaw([...primeVueExtendedCells, ...primeVueCells]);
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
    collapseNewItems: collapseNewItems.value,
    hideArraySummaryValidation: hideArraySummaryValidation.value,
    initCollapsed: initCollapsed.value,
    hideAvatar: hideAvatar.value,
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
  getFormModeOverride: () => (dark.value ? 'dark' : 'light'),
  setFormModeOverride: (value: 'light' | 'dark') => {
    mode.value = value;
  },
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
  // reset to the demo tab when the user explicitly opens another example
  // (initial load from the URL keeps the `active-tab` query parameter instead)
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
  toast.add({
    severity: 'info',
    summary: 'Reloaded',
    detail: `Original ${key} loaded`,
    life: 2200,
  });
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
  const next = action.apply(state);
  if (next) {
    const normalized = {
      ...next,
      uischemas: 'uischemas' in next ? parseRegistry(next.uischemas ?? []) : state.uischemas,
      additionalErrors:
        'additionalErrors' in next ? [...(next.additionalErrors ?? [])] : state.additionalErrors,
    };
    Object.assign(state, normalized);
  }
  models.data = stringify(state.data);
};

watch(
  currentExample,
  (example) => {
    if (example) loadExample(example);
  },
  { immediate: true },
);
watch(locale, () => {
  if (currentExample.value) state.i18n = currentExample.value.i18n;
});
watch(themeName, (name) => usePreset(themePresets[name]));
watch(
  dark,
  (enabled) => {
    syncDocumentTheme(enabled);
  },
  { immediate: true },
);

onMounted(() => {
  // Apply the persisted theme preset on load (themePresets is initialized
  // below, so this can't run in an immediate watch during setup).
  usePreset(themePresets[themeName.value]);
  mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
  systemDark.value = mediaQuery?.matches ?? false;
  mediaQuery?.addEventListener('change', handleSystemThemeChange);
});
onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', handleSystemThemeChange);
  syncDocumentTheme(false);
});

const themePresets = {
  aura: Aura,
  lara: Lara,
  material: Material,
  nora: Nora,
};
const themeOptions = [
  { label: 'Aura', value: 'aura' },
  { label: 'Lara', value: 'lara' },
  { label: 'Material', value: 'material' },
  { label: 'Nora', value: 'nora' },
];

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
  {
    key: 'required',
    label: 'Hide required asterisk',
    description: 'Hide asterisks in required labels',
    model: hideRequiredAsterisk,
  },
  {
    key: 'description',
    label: 'Show unfocused description',
    description: 'Keep descriptions visible',
    model: showUnfocusedDescription,
  },
  {
    key: 'restrict',
    label: 'Restrict',
    description: 'Restrict strings to maxLength',
    model: restrict,
  },
  {
    key: 'trim',
    label: 'Trim text values',
    description: 'Trim text values before committing changes',
    model: trim,
  },
  {
    key: 'break-horizontal',
    label: 'Break horizontal layouts',
    description: 'Stack horizontal layout controls',
    model: breakHorizontal,
  },
  { key: 'readonly', label: 'Read-only', description: 'Disable all controls', model: readonly },
  {
    key: 'collapse-new',
    label: 'Collapse new array items',
    description: 'Keep newly added items closed',
    model: collapseNewItems,
  },
  {
    key: 'array-errors',
    label: 'Hide array summary validation',
    description: 'Hide array validation summaries',
    model: hideArraySummaryValidation,
  },
  {
    key: 'collapsed',
    label: 'Collapse arrays initially',
    description: 'Start arrays collapsed',
    model: initCollapsed,
  },
  {
    key: 'avatar',
    label: 'Hide array item avatar',
    description: 'Hide array index avatars',
    model: hideAvatar,
  },
  {
    key: 'touch',
    label: 'Filter errors before touch',
    description: 'Delay field errors until interaction',
    model: enableFilterErrorsBeforeTouch,
  },
  {
    key: 'additional-properties',
    label: 'Allow additional properties by default',
    description: 'Allow new properties when additionalProperties is omitted',
    model: allowAdditionalPropertiesIfMissing,
  },
  {
    key: 'checkbox-label',
    label: 'Hide checkbox labels',
    description: 'Hide labels next to boolean checkboxes',
    model: hideCheckboxLabel,
  },
  { key: 'form-only', label: 'Form only', description: 'Hide the demo chrome', model: formOnly },
];
</script>
