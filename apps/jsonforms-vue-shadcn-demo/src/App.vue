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
        :active-example="currentExample?.name ?? ''"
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

        <DemoWorkspaceView v-else-if="currentExample" v-model="activeTab" v-bind="workspaceView">
          <template #remove-font-form="{ remove }">
            <Button variant="outline" type="button" @click="remove">Remove first form</Button>
          </template>
          <template #actions>
            <div class="action-row">
              <Button
                v-for="action in currentExample.actions"
                :key="action.label"
                variant="outline"
                type="button"
                @click="applyExampleAction(action)"
              >
                {{ action.label }}
              </Button>
            </div>
          </template>
        </DemoWorkspaceView>
      </main>

      <DemoSettingsPanel
        v-if="!formOnly"
        :state="settingsState"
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
  WebComponentLogo,
  useDemoWorkspaceProps,
  DemoWorkspaceView,
  fontExampleName,
  useDemoSettings,
  useDemoNavigation,
  demoEditorTabs,
  useDemoWorkspaceForm,
  useDemoViewPreferences,
  useDemoColorMode,
  downloadEmbeddedFormDocument,
  type DemoEditorKind as EditorKey,
} from '@chobantonov/jsonforms-vue-demo-common';
import {
  shadcnExtendedCells,
  shadcnExtendedRenderers,
  ResolvedJsonForms,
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
import { computed, h, reactive, ref, useTemplateRef, watch } from 'vue';
import ShadcnVueLogo from './assets/ShadcnVueLogo.vue';
import DemoHeader from './components/DemoHeader.vue';
import DemoSettingsPanel from './components/DemoSettingsPanel.vue';
import DemoSidebar from './components/DemoSidebar.vue';
import DemoWorkspace from './components/DemoWorkspace.vue';
import EditorPanel from './components/EditorPanel.vue';

const { locale, localePreference, mode, layout } = useDemoViewPreferences('shadcn');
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
} = useDemoNavigation('shadcn', locale);
const validationMode = ref<ValidationMode>('ValidateAndShow');
const header = useTemplateRef<InstanceType<typeof DemoHeader>>('header');
const formDocumentError = ref('');
const dark = useDemoColorMode(mode);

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
  appliedSchema,
  originals,
  validation,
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
  directForm: ResolvedJsonForms,
  wrapForm: (form, dark, lang) =>
    h('div', { lang, class: dark ? 'demo-form-dark' : 'demo-form-light' }, [form]),
  webComponent: {
    enabled: useWebComponent,
    tag: 'jsonforms-vue-shadcn',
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

const workspaceProps = useDemoWorkspaceProps({ activeTab, layout, formOnly, rtl, validation });

const importForm = async (file: File) => {
  formDocumentError.value = '';
  try {
    await importExample(file);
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
const workspaceView = computed(() => ({
  workspace: { ...workspaceProps.value, title: currentExample.value?.label ?? '' },
  components: {
    surface: 'div' as const,
    workspace: DemoWorkspace,
    form: JsonFormsHost,
    editor: EditorPanel,
  },
  formKey: formHostKey.value,
  fontExample: currentExample.value?.name === fontExampleName,
  dark: dark.value,
  editor: {
    schema: appliedSchema.value,
    errors: editorErrors,
    read: readModel,
    update: updateModel,
    reload: reloadModel,
    apply: applyModel,
  },
}));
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
