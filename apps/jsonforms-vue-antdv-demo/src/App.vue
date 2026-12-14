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
        @update-setting="updateSetting"
        @restore-focus="header?.focusSettings()"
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

          <Card v-if="formOnly" class="form-card standalone" :key="currentExample.name">
            <JsonFormsHost />
          </Card>

          <DemoWorkspace
            v-else
            v-model="activeTab"
            :tabs="visibleEditorTabs"
            :layout="layout"
            :rtl="rtl"
            :error-count="errors.length"
            :messages="validationMessages"
          >
            <template #demo><DemoPanel /></template>
            <template #editor="{ tab }">
              <EditorPanel
                :model-value="readModel(tab.key)"
                :title="tab.label"
                :dark="dark"
                @update:model-value="updateModel(tab.key, $event)"
                @reload="reloadModel(tab.key)"
                @apply="applyModel(tab.key)"
              />
            </template>
          </DemoWorkspace>
        </section>
      </main>
      <Modal
        :open="!!submitFeedback"
        :title="locale === 'bg' ? 'Изпращане' : 'Submit'"
        @cancel="closeSubmitFeedback"
      >
        <p role="status">{{ submitFeedback?.message }}</p>
        <template #footer>
          <Button v-if="submitFeedback?.complete" type="primary" @click="closeSubmitFeedback">
            OK
          </Button>
        </template>
      </Modal>
    </div>
  </ConfigProvider>
</template>

<script setup lang="ts">
import {
  createDemoExamples,
  useDemoEditorTabs,
  useDemoWorkspaceForm,
  useDemoViewPreferences,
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
import {
  Button,
  Card,
  ConfigProvider,
  Modal,
  Space,
  message,
  theme as antdTheme,
} from 'ant-design-vue';
import { computed, defineComponent, h, ref, watch } from 'vue';
import AntDesignVueLogo from './assets/AntDesignVueLogo.vue';
import WebComponentLogo from './assets/WebComponentLogo.vue';
import DemoHeader from './components/DemoHeader.vue';
import DemoSettings from './components/DemoSettings.vue';
import DemoSidebar from './components/DemoSidebar.vue';
import DemoWorkspace from './components/DemoWorkspace.vue';
import EditorPanel from './components/EditorPanel.vue';

const { locale, mode, layout } = useDemoViewPreferences('antdv');
const rtl = ref(false);
const readonly = useHistoryHashQuery<boolean>('read-only', false);
const formOnly = useHistoryHashQuery<boolean>('form-only', false);
const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
const sidebarOpen = useDemoDrawer();
const compact = useDemoMediaQuery('(max-width: 700px)');
const header = ref<InstanceType<typeof DemoHeader>>();
const validationMode = ref<ValidationMode>('ValidateAndShow');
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
  filterKeywords,
  updateSetting,
  loadExample,
  applyModel: applyEditorModel,
  applyExampleAction,
  JsonFormsHost,
  submitFeedback,
  closeSubmitFeedback,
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
        h(Card, { class: 'form-card', key: currentExample.value?.name }, () => h(JsonFormsHost)),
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
