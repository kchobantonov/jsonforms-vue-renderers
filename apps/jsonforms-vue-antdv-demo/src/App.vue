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
        :compact="compact"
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
        :active-example="currentExample?.name ?? ''"
        @select="openExample"
        @restore-focus="header?.focusNavigation()"
      />

      <DemoSettingsPanel
        v-if="!formOnly"
        :state="settingsState"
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

        <DemoWorkspaceView v-else-if="currentExample" v-model="activeTab" v-bind="workspaceView">
          <template #remove-font-form="{ remove }">
            <Button @click="remove">Remove first form</Button>
          </template>
          <template #actions>
            <Space wrap>
              <Button
                v-for="action in currentExample.actions"
                :key="action.label"
                @click="applyExampleAction(action)"
              >
                {{ action.label }}
              </Button>
            </Space>
          </template>
        </DemoWorkspaceView>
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
  WebComponentLogo,
  useDemoWorkspaceProps,
  DemoWorkspaceView,
  fontExampleName,
  useDemoSettings,
  useDemoNavigation,
  useDemoWorkspaceForm,
  useDemoViewPreferences,
  useDemoColorMode,
  downloadEmbeddedFormDocument,
  type DemoEditorKind as EditorKey,
  useDemoMediaQuery,
} from '@chobantonov/jsonforms-vue-demo-common';
import { antdvCells, antdvRenderers } from '@chobantonov/jsonforms-vue-antdv-renderers';
import {
  antdvExtendedCells,
  antdvExtendedRenderers,
  ResolvedJsonForms,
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
import { computed, h, ref, watch } from 'vue';
import AntDesignVueLogo from './assets/AntDesignVueLogo.vue';
import DemoHeader from './components/DemoHeader.vue';
import DemoSettingsPanel from './components/DemoSettingsPanel.vue';
import DemoSidebar from './components/DemoSidebar.vue';
import DemoWorkspace from './components/DemoWorkspace.vue';
import EditorPanel from './components/EditorPanel.vue';

const { locale, localePreference, mode, layout } = useDemoViewPreferences('antdv');
const rtl = ref(false);
const {
  readonly,
  formOnly,
  useWebComponent,
  sidebarOpen,
  activeTab,
  exampleName,
  examples,
  currentExample,
  formHostKey,
  home,
  openExample,
  importExample,
} = useDemoNavigation('antdv', locale);
const compact = useDemoMediaQuery('(max-width: 700px)');
const header = ref<InstanceType<typeof DemoHeader>>();
const validationMode = ref<ValidationMode>('ValidateAndShow');
const formDocumentInput = ref<HTMLInputElement>();
const dark = useDemoColorMode(mode);
const themeConfig = computed(() => ({
  algorithm: dark.value ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
}));

const webComponentCustomStyle = `
  .jsonforms-antdv-webcomponent {
    background: var(--surface-card);
  }
`;
const {
  models,
  appliedSchema,
  originals,
  validation,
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
  directForm: ResolvedJsonForms,
  wrapForm: (form, dark, lang) =>
    h(
      ConfigProvider,
      {
        theme: { algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm },
      },
      () => h('div', { lang, class: dark ? 'demo-form-dark' : 'demo-form-light' }, [form]),
    ),
  webComponent: {
    enabled: useWebComponent,
    tag: 'jsonforms-vue-antdv',
    header: WebComponentLogo,
    customStyle: webComponentCustomStyle,
  },
});

const { settingsOpen, settingsState } = useDemoSettings(formOnly, {
  mode,
  layout,
  rtl,
  locale: localePreference,
  validationMode,
  readonly,
  filterKeywords,
});
const modalOpen = computed(
  () => !formOnly.value && (settingsOpen.value || (compact.value && sidebarOpen.value)),
);

const workspaceProps = useDemoWorkspaceProps({ activeTab, layout, formOnly, rtl, validation });

const importForm = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    await importExample(file);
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
const workspaceView = computed(() => ({
  workspace: { ...workspaceProps.value, title: currentExample.value?.label ?? '' },
  components: { surface: Card, workspace: DemoWorkspace, form: JsonFormsHost, editor: EditorPanel },
  formKey: formHostKey.value,
  fontExample: currentExample.value?.name === fontExampleName,
  dark: dark.value,
  editor: {
    schema: appliedSchema.value,
    read: readModel,
    update: updateModel,
    reload: reloadModel,
    apply: applyModel,
  },
}));
watch(currentExample, (example) => example && loadExample(example), {
  immediate: true,
});
</script>
