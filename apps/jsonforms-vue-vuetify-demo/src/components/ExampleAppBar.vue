<script setup lang="ts">
import { computed, toRefs, useTemplateRef } from 'vue';
import { useDisplay } from 'vuetify';
import type { VAppBarNavIcon, VBtn } from 'vuetify/components';
import { useAppStore } from '../store';
import VuetifyLogo from '../assets/VuetifyLogo.vue';
import WebComponentLogo from '../assets/WebComponentLogo.vue';
import ThemeSwitcher from './ThemeSwitcher.vue';

defineProps<{ canExport: boolean }>();
const emit = defineEmits<{ importForm: []; exportForm: [] }>();

const appStore = useAppStore();
const { drawer, formOnly, useWebComponentView, settings: settingsOpen } = toRefs(appStore);
const { xs } = useDisplay();
const iconSize = computed(() => (xs.value ? 34 : 44));
const navigationLabel = computed(() => (appStore.drawer ? 'Hide navigation' : 'Show navigation'));
const formOnlyLabel = computed(() => (appStore.formOnly ? 'Show full app' : 'Show form only'));
const hostLabel = computed(() =>
  appStore.useWebComponentView ? 'Use Vue renderer' : 'Use web component',
);
const navigationTrigger = useTemplateRef<VAppBarNavIcon>('navigation');
const settingsTrigger = useTemplateRef<VBtn>('settings');

function toggleNavigation() {
  appStore.drawer = !appStore.drawer;
}

function goHome() {
  appStore.exampleName = '';
}

function toggleFormOnly() {
  appStore.formOnly = !appStore.formOnly;
}

function toggleHost() {
  appStore.useWebComponentView = !appStore.useWebComponentView;
}

function openSettings() {
  appStore.settings = true;
}

defineExpose({
  focusNavigation: () => navigationTrigger.value?.$el.focus(),
  focusSettings: () => settingsTrigger.value?.$el.focus(),
});
</script>

<template>
  <v-app-bar>
    <v-app-bar-nav-icon
      v-if="!formOnly"
      ref="navigation"
      v-tooltip="navigationLabel"
      class="ms-1"
      :size="iconSize"
      :aria-label="navigationLabel"
      :aria-expanded="drawer"
      aria-controls="example-navigation"
      @click="toggleNavigation"
    />
    <v-toolbar-title class="ms-0">
      <v-btn
        variant="text"
        class="px-1 text-none"
        min-width="0"
        aria-label="JSON Forms Vuetify home"
        @click="goHome"
      >
        <VuetifyLogo width="24" height="28" aria-hidden="true" />
        <span class="ms-2 d-none d-md-inline">JSON Forms Vuetify</span>
      </v-btn>
    </v-toolbar-title>
    <v-toolbar-items class="align-center me-1">
      <v-btn
        v-tooltip="'Import form'"
        icon="$importForm"
        variant="text"
        :size="iconSize"
        aria-label="Import form"
        @click="emit('importForm')"
      />
      <template v-if="canExport">
        <v-btn
          v-tooltip="'Export form'"
          icon="$exportForm"
          variant="text"
          :size="iconSize"
          aria-label="Export form"
          @click="emit('exportForm')"
        />
        <v-btn
          v-tooltip="formOnlyLabel"
          :icon="formOnly ? '$iconFormWrapperShow' : '$iconFormWrapperHide'"
          variant="text"
          :size="iconSize"
          :active="formOnly"
          :aria-label="formOnlyLabel"
          :aria-pressed="formOnly"
          @click="toggleFormOnly"
        />
        <v-btn
          v-tooltip="hostLabel"
          icon
          variant="text"
          :size="iconSize"
          :active="useWebComponentView"
          :aria-label="hostLabel"
          :aria-pressed="useWebComponentView"
          @click="toggleHost"
        >
          <WebComponentLogo
            height="24"
            width="24"
            :animate="useWebComponentView"
            aria-hidden="true"
          />
        </v-btn>
      </template>
      <v-btn
        v-tooltip="'GitHub'"
        icon="$github"
        variant="text"
        :size="iconSize"
        href="https://github.com/kchobantonov/jsonforms-vue-renderers"
        rel="noopener"
        target="_blank"
        aria-label="GitHub"
      />
      <ThemeSwitcher :button-size="iconSize" />
      <v-btn
        v-if="!formOnly"
        ref="settings"
        v-tooltip="'Settings'"
        icon="$settings"
        variant="text"
        :size="iconSize"
        aria-label="Settings"
        :aria-expanded="settingsOpen"
        aria-controls="example-settings"
        @click="openSettings"
      />
    </v-toolbar-items>
  </v-app-bar>
</template>
