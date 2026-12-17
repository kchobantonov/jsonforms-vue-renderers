<script setup lang="ts">
import { computed, inject, markRaw, ref, watch } from 'vue';
import ExampleAppBar from './components/ExampleAppBar.vue';
import ExampleDrawer from './components/ExampleDrawer.vue';
import ExampleSettings from './components/ExampleSettings.vue';

import ExampleView from './views/ExampleView.vue';
import HomeView from './views/HomeView.vue';

import { getLightDarkTheme } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { useMediaQuery } from '@vueuse/core';
import { useTheme } from 'vuetify';
import { useAppStore } from './store';
import {
  createDemoExampleDataCache,
  findDemoExample,
  parseEmbeddedFormDocument,
  resolveRendererConfig,
} from '@chobantonov/jsonforms-vue-demo-common';

const appStore = useAppStore();
const exampleData = createDemoExampleDataCache();

const example = computed(() => findDemoExample(appStore.examples, appStore.exampleName));

const appBar = ref<InstanceType<typeof ExampleAppBar>>();
const exampleView = ref<InstanceType<typeof ExampleView>>();
const effectiveConfig = computed(
  () =>
    exampleView.value?.effectiveConfig ??
    resolveRendererConfig(example.value?.input.config, appStore.jsonforms.configOverrides),
);
const formDocumentInput = ref<HTMLInputElement>();
const formDocumentError = ref('');
const showFormDocumentError = ref(false);

const reportFormDocumentError = (error: unknown) => {
  formDocumentError.value = String(error);
  showFormDocumentError.value = true;
};

const importForm = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const form = parseEmbeddedFormDocument(await file.text());
    const name = 'imported-form';
    appStore.examples = markRaw([
      { name, label: file.name, input: form },
      ...appStore.examples.filter((item) => item.name !== name),
    ]);
    appStore.exampleName = name;
    appStore.activeTab = 'demo';
    appStore.formOnly = false;
  } catch (error) {
    reportFormDocumentError(error);
  }
};

const exportForm = () => {
  try {
    exampleView.value?.exportForm();
  } catch (error) {
    reportFormDocumentError(error);
  }
};

watch(
  () => appStore.formOnly,
  (formOnly) => {
    if (formOnly) appStore.settings = false;
  },
);

const themeInstance = useTheme();
const isPreferredDark = useMediaQuery('(prefers-color-scheme: dark)');
const activeTheme = computed(() => {
  const themes = themeInstance.themes.value;
  return getLightDarkTheme(
    appStore.dark ?? isPreferredDark.value,
    appStore.theme === 'system' ? '' : appStore.theme,
    (name) => Object.prototype.hasOwnProperty.call(themes, name),
    (name) => themes[name].dark,
  );
});
</script>

<template>
  <v-locale-provider :rtl="appStore.rtl" :locale="appStore.jsonforms.locale">
    <v-theme-provider :theme="activeTheme">
      <v-app>
        <example-app-bar
          ref="appBar"
          :can-export="Boolean(example)"
          @import-form="formDocumentInput?.click()"
          @export-form="exportForm"
        />
        <input
          ref="formDocumentInput"
          type="file"
          accept=".form.json,application/json"
          hidden
          @change="importForm"
        />
        <v-snackbar v-model="showFormDocumentError">{{ formDocumentError }}</v-snackbar>
        <example-drawer
          v-if="!appStore.formOnly"
          :active-example="example?.name"
          @restore-focus="appBar?.focusNavigation()"
        />
        <example-settings
          v-if="!appStore.formOnly"
          :config="effectiveConfig"
          @restore-focus="appBar?.focusSettings()"
        />
        <Suspense>
          <v-main>
            <example-view
              v-if="example"
              ref="exampleView"
              :example="example"
              :example-data="exampleData"
            />
            <home-view v-else></home-view>
          </v-main>
        </Suspense>
      </v-app>
    </v-theme-provider>
  </v-locale-provider>
</template>

<style>
@import '@jsonforms/vue-vuetify/lib/jsonforms-vue-vuetify.css';
@import '@chobantonov/jsonforms-vue-extended-renderers/lib/jsonforms-vue-extended-renderers.css';
@import '@chobantonov/jsonforms-vue-vuetify-extended-renderers/lib/jsonforms-vue-vuetify-extended.css';
</style>
