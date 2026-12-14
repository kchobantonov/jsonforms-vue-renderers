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
              <DemoSplitter v-if="layout === 'demo-and-data'" :rtl="rtl">
                <DemoPanel />
                <template #data>
                  <EditorPanel
                    :model-value="readModel('data')"
                    @update:model-value="updateModel('data', $event)"
                    title="Data"
                    :dark="dark"
                    @reload="reloadModel('data')"
                    @apply="applyModel('data')"
                  />
                </template>
              </DemoSplitter>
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
  DemoSplitter,
  createDemoExamples,
  demoLayoutOptions as layoutOptions,
  demoLocaleOptions,
  demoModeOptions as modeOptions,
  demoValidationOptions as validationOptions,
  useDemoEditorTabs,
  useDemoWorkspaceForm,
  useLocalStorage,
  useDemoColorMode,
  downloadEmbeddedFormDocument,
  parseEmbeddedFormDocument,
  formatValidationErrors,
  type DemoEditorKind as EditorKey,
  type DemoExample,
  useDemoActiveTab,
  useDemoDrawer,
  useHistoryHash,
  useHistoryHashQuery,
} from '@chobantonov/jsonforms-vue-demo-common';
import { antdvCells, antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import {
  antdvExtendedCells,
  antdvExtendedRenderers,
} from '@chobantonov/jsonforms-vue-antdv-extended-renderers';
import type { ValidationMode } from '@jsonforms/core';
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
import { computed, defineComponent, h, ref, toRefs, watch } from 'vue';
import AntDesignVueLogo from './assets/AntDesignVueLogo.vue';
import WebComponentLogo from './assets/WebComponentLogo.vue';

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
const rtl = ref(false);
const readonly = useHistoryHashQuery<boolean>('read-only', false);
const formOnly = useHistoryHashQuery<boolean>('form-only', false);
const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
const sidebarOpen = useDemoDrawer();
const validationMode = ref<ValidationMode>('ValidateAndShow');
const layout = useLocalStorage<'' | 'demo-and-data'>('antdv-example-layout', '');
const activeTab = useDemoActiveTab();
const settingsOpen = ref(false);
const search = ref('');
const exampleName = useHistoryHash('');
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
const dark = useDemoColorMode(mode);
const themeConfig = computed(() => ({
  algorithm: dark.value ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
}));
const visibleEditorTabs = useDemoEditorTabs(layout, activeTab);

const webComponentCustomStyle = `
  .jsonforms-antdv-webcomponent {
    background: var(--surface-card);
  }
`;
const {
  models,
  originals,
  errors,
  settings,
  loadExample,
  applyModel: applyEditorModel,
  applyExampleAction,
  JsonFormsHost,
} = useDemoWorkspaceForm({
  example: currentExample,
  locale,
  mode,
  readonly,
  validationMode,
  dark,
  rtl,
  renderers: [...antdvRenderers, ...antdvExtendedRenderers],
  cells: [...antdvExtendedCells, ...antdvCells],
  webComponent: {
    enabled: useWebComponent,
    tag: 'jsonforms-vue-antdv',
    header: WebComponentLogo,
    customStyle: webComponentCustomStyle,
  },
});
const {
  hideRequiredAsterisk,
  showUnfocusedDescription,
  restrict,
  trim,
  breakHorizontal,
  enableFilterErrorsBeforeTouch,
  filterErrorKeywordsBeforeTouch,
  allowAdditionalPropertiesIfMissing,
  hideCheckboxLabel,
} = toRefs(settings);
const validationMessages = computed(() => formatValidationErrors(errors.value));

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
    applyEditorModel(key);
    void message.success(`${key} updated`);
  } catch (error) {
    void message.error(String(error));
  }
};
watch(currentExample, (example) => example && loadExample(example), {
  immediate: true,
});
const localeOptions = demoLocaleOptions();
</script>
