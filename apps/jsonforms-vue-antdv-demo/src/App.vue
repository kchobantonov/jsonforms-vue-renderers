<template>
  <ConfigProvider :theme="themeConfig" :direction="rtl ? 'rtl' : 'ltr'">
    <div class="app-shell" :class="{ 'app-dark': dark }" :dir="rtl ? 'rtl' : 'ltr'">
      <DemoHeader
        ref="header"
        v-model:mode="mode"
        :sidebar-open="sidebarOpen"
        :settings-open="settingsOpen"
        :form-only="formOnly"
        :has-example="!home"
        :use-web-component="useWebComponent"
        :dark="dark"
        :rtl="rtl"
        :inert="modalOpen"
        @toggle-navigation="sidebarOpen = !sidebarOpen"
        @go-home="exampleName = ''"
        @import-form="formDocumentInput?.click()"
        @export-form="exportForm"
        @toggle-form-only="formOnly = !formOnly"
        @toggle-web-component="useWebComponent = !useWebComponent"
        @open-settings="settingsOpen = true"
      />
      <input
        ref="formDocumentInput"
        type="file"
        accept=".form.json,application/json"
        hidden
        @change="importForm"
      />

      <DemoSidebar
        v-if="!formOnly"
        v-model:open="sidebarOpen"
        :compact="compact"
        :inert="settingsOpen"
        :rtl="rtl"
        :examples="examples"
        :active-example="exampleName"
        @select="openExample"
        @restore-focus="header?.focusNavigation()"
      />

      <main :inert="modalOpen" :class="{ 'no-sidebar': compact || !sidebarOpen || formOnly }">
        <section v-if="home" class="hero">
          <AntDesignVueLogo class="hero-logo" />
          <div>
            <h1>JSON Forms Ant Design Vue</h1>
            <p>More Forms. Less Code.</p>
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

      <DemoSettings
        v-if="!formOnly"
        v-model:open="settingsOpen"
        v-model:mode="mode"
        v-model:layout="layout"
        v-model:rtl="rtl"
        v-model:locale="locale"
        v-model:validation-mode="validationMode"
        v-model:readonly="readonly"
        v-model:filter-keywords="filterKeywords"
        :settings="formSettings"
        :array-settings="arraySettings"
        @update-setting="updateSetting"
        @restore-focus="header?.focusSettings()"
      />
    </div>
  </ConfigProvider>
</template>

<script setup lang="ts">
import {
  MonacoEditor,
  DemoSplitter,
  createDemoExamples,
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
  useDemoMediaQuery,
  useHistoryHash,
  useHistoryHashQuery,
} from '@chobantonov/jsonforms-vue-demo-common';
import { antdvCells, antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import {
  antdvExtendedCells,
  antdvExtendedRenderers,
} from '@chobantonov/jsonforms-vue-antdv-extended-renderers';
import type { ValidationMode } from '@jsonforms/core';
import { ExclamationCircleOutlined } from '@ant-design/icons-vue';
import {
  Button,
  ConfigProvider,
  Space,
  TabPane,
  Tabs,
  Tooltip,
  message,
  theme as antdTheme,
} from 'ant-design-vue';
import { computed, defineComponent, h, ref, toRef, watch } from 'vue';
import AntDesignVueLogo from './assets/AntDesignVueLogo.vue';
import WebComponentLogo from './assets/WebComponentLogo.vue';
import DemoHeader from './components/DemoHeader.vue';
import DemoSettings from './components/DemoSettings.vue';
import DemoSidebar from './components/DemoSidebar.vue';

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
const compact = useDemoMediaQuery('(max-width: 700px)');
const header = ref<InstanceType<typeof DemoHeader>>();
const validationMode = ref<ValidationMode>('ValidateAndShow');
const layout = useLocalStorage<'' | 'demo-and-data'>('antdv-example-layout', '');
const activeTab = useDemoActiveTab();
const settingsOpen = ref(false);
const modalOpen = computed(
  () => !formOnly.value && (settingsOpen.value || (compact.value && sidebarOpen.value)),
);
watch(formOnly, (isFormOnly) => {
  if (isFormOnly) settingsOpen.value = false;
});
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
  settings: formSettings,
  arraySettings,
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
const filterKeywords = toRef(formSettings, 'filterErrorKeywordsBeforeTouch');
function updateSetting(
  key: Exclude<keyof typeof formSettings, 'filterErrorKeywordsBeforeTouch'>,
  value: boolean,
) {
  formSettings[key] = value;
}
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
</script>
