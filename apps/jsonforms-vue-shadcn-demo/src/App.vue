<template>
  <ConfigProvider :dir="rtl ? 'rtl' : 'ltr'">
    <div class="app-shell" :class="{ 'app-dark': dark }" :dir="rtl ? 'rtl' : 'ltr'">
      <DemoHeader
        ref="header"
        v-model:sidebar-open="sidebarOpen"
        v-model:form-only="formOnly"
        v-model:use-web-component="useWebComponent"
        v-model:mode="mode"
        :dark="dark"
        :has-example="!home"
        @home="exampleName = ''"
        @import-form="importForm"
        @export-form="exportForm"
        @settings="settingsOpen = true"
      />

      <p v-if="formDocumentError" role="alert">{{ formDocumentError }}</p>
      <DemoSidebar
        v-if="!formOnly"
        v-model:open="sidebarOpen"
        :examples="examples"
        :active-example="exampleName"
        @select="openExample"
        @restore-focus="header?.focusNavigation()"
      />

      <main :class="{ 'form-only': formOnly, 'no-sidebar': !sidebarOpen || formOnly }">
        <section v-if="home" class="hero">
          <div class="hero-logo"><ShadcnVueLogo /></div>
          <div>
            <h1>JSON Forms shadcn-vue</h1>
            <p>More Forms. Less Code.</p>
            <Button type="button" @click="openExample('main')">Open Demo</Button>
          </div>
        </section>

        <div
          v-else-if="formOnly && currentExample"
          class="form-card standalone"
          :key="currentExample.name"
        >
          <JsonFormsHost />
        </div>

        <section v-else-if="currentExample" class="workspace">
          <div class="workspace-title">
            <h1>{{ currentExample.label }}</h1>
          </div>

          <DemoWorkspace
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
                @update:model-value="updateModel(tab.key, $event)"
                :title="tab.label"
                :dark="dark"
                :error="editorErrors[tab.key]"
                @reload="reloadModel(tab.key)"
                @apply="applyModel(tab.key)"
              />
            </template>
          </DemoWorkspace>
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
        :settings="settings"
        @update-setting="updateSetting"
        @restore-focus="header?.focusSettings()"
      />
      <Dialog :open="!!submitFeedback" @update:open="!$event && closeSubmitFeedback()">
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{{ locale === 'bg' ? 'Изпращане' : 'Submit' }}</DialogTitle>
            <DialogDescription role="status">{{ submitFeedback?.message }}</DialogDescription>
          </DialogHeader>
          <DialogFooter v-if="submitFeedback?.complete">
            <Button type="button" @click="closeSubmitFeedback">OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  </ConfigProvider>
</template>

<script setup lang="ts">
import {
  createDemoExamples,
  useDemoEditorTabs,
  demoEditorTabs,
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
  useHistoryHash,
  useHistoryHashQuery,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  shadcnExtendedCells,
  shadcnExtendedRenderers,
} from '@chobantonov/jsonforms-vue-shadcn-extended-renderers';
import { shadcnCells, shadcnRenderers } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import type { ValidationMode } from '@jsonforms/core';
import { ConfigProvider } from 'reka-ui';
import { computed, defineComponent, h, reactive, ref, useTemplateRef, watch } from 'vue';
import WebComponentLogo from './assets/WebComponentLogo.vue';
import ShadcnVueLogo from './assets/ShadcnVueLogo.vue';
import DemoHeader from './components/DemoHeader.vue';
import DemoSettings from './components/DemoSettings.vue';
import DemoSidebar from './components/DemoSidebar.vue';
import DemoWorkspace from './components/DemoWorkspace.vue';
import EditorPanel from './components/EditorPanel.vue';

const { locale, mode, layout } = useDemoViewPreferences('shadcn');
const rtl = ref(false);
const readonly = useHistoryHashQuery<boolean>('read-only', false);
const formOnly = useHistoryHashQuery<boolean>('form-only', false);
const useWebComponent = useHistoryHashQuery<boolean>('use-webcomponent', false);
const sidebarOpen = useDemoDrawer();
const validationMode = ref<ValidationMode>('ValidateAndShow');
const activeTab = useDemoActiveTab();
const settingsOpen = ref(false);
watch(formOnly, (value) => {
  if (value) settingsOpen.value = false;
});
const header = useTemplateRef<InstanceType<typeof DemoHeader>>('header');
const exampleName = useHistoryHash('');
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
const dark = useDemoColorMode(mode);
const visibleEditorTabs = useDemoEditorTabs(layout, activeTab);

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
const {
  models,
  originals,
  errors,
  settings,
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
  renderers: [...shadcnRenderers, ...shadcnExtendedRenderers],
  cells: [...shadcnExtendedCells, ...shadcnCells],
  webComponent: {
    enabled: useWebComponent,
    tag: 'jsonforms-vue-shadcn',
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
          h(
            'div',
            { class: 'action-row' },
            (currentExample.value?.actions ?? []).map((action: any) =>
              h(
                Button,
                {
                  key: action.label,
                  variant: 'outline',
                  type: 'button',
                  onClick: () => applyExampleAction(action),
                },
                { default: () => action.label },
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
const importForm = async (file: File) => {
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
    applyEditorModel(key);
    delete editorErrors[key];
  } catch (error) {
    editorErrors[key] = `Unable to apply ${key}. ${String(error)}`;
  }
};
watch(
  currentExample,
  (example) => {
    if (!example) return;
    for (const { key } of demoEditorTabs) delete editorErrors[key];
    loadExample(example);
  },
  { immediate: true },
);
</script>
