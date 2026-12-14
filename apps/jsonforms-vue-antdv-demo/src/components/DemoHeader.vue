<template>
  <header class="topbar" :inert="inert">
    <Tooltip v-if="!formOnly" :title="navigationLabel">
      <Button
        type="text"
        shape="circle"
        ref="navigationTrigger"
        :aria-label="navigationLabel"
        :aria-expanded="sidebarOpen"
        @click="emit('toggleNavigation')"
      >
        <component :is="navigationIcon" />
      </Button>
    </Tooltip>
    <Button class="brand" type="text" aria-label="JSON Forms home" @click="emit('goHome')">
      <AntDesignVueLogo class="brand-logo" />
      <span>
        <strong>JSON Forms</strong>
        <small>Vue · Ant Design</small>
      </span>
    </Button>
    <div class="topbar-actions">
      <Tooltip title="Import form">
        <Button type="text" shape="circle" aria-label="Import form" @click="emit('importForm')">
          <UploadOutlined />
        </Button>
      </Tooltip>
      <Tooltip v-if="hasExample" title="Export form">
        <Button type="text" shape="circle" aria-label="Export form" @click="emit('exportForm')">
          <DownloadOutlined />
        </Button>
      </Tooltip>
      <Tooltip v-if="hasExample" :title="formOnlyLabel">
        <Button
          type="text"
          shape="circle"
          :aria-label="formOnlyLabel"
          :aria-pressed="formOnly"
          @click="emit('toggleFormOnly')"
        >
          <component :is="formOnlyIcon" />
        </Button>
      </Tooltip>
      <Tooltip v-if="hasExample" :title="hostLabel">
        <Button
          type="text"
          shape="circle"
          :class="{ 'topbar-toggle-active': useWebComponent }"
          :aria-label="hostLabel"
          :aria-pressed="useWebComponent"
          @click="emit('toggleWebComponent')"
        >
          <WebComponentLogo :animate="useWebComponent" :on-surface-color="iconColor" />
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
      <Popover title="Theme mode" trigger="click" :placement="themePlacement">
        <template #content>
          <Segmented v-model:value="mode" :options="modeOptions" />
        </template>
        <Button type="text" shape="circle" aria-label="Customize theme" title="Customize theme">
          <BgColorsOutlined />
        </Button>
      </Popover>
      <Tooltip v-if="!formOnly" title="Settings">
        <Button
          ref="settingsTrigger"
          type="text"
          shape="circle"
          aria-label="Settings"
          :aria-expanded="settingsOpen"
          @click="emit('openSettings')"
        >
          <SettingOutlined />
        </Button>
      </Tooltip>
    </div>
  </header>
</template>

<script setup lang="ts">
import {
  BgColorsOutlined,
  DownloadOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  GithubOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  UploadOutlined,
} from '@ant-design/icons-vue';
import { demoModeOptions as modeOptions } from '@chobantonov/jsonforms-vue-demo-common';
import { Button, Popover, Segmented, Tooltip } from 'ant-design-vue';
import { computed, ref } from 'vue';
import AntDesignVueLogo from '../assets/AntDesignVueLogo.vue';
import WebComponentLogo from '../assets/WebComponentLogo.vue';

const props = defineProps<{
  sidebarOpen: boolean;
  settingsOpen: boolean;
  formOnly: boolean;
  hasExample: boolean;
  useWebComponent: boolean;
  dark: boolean;
  rtl: boolean;
  inert: boolean;
}>();
const emit = defineEmits<{
  toggleNavigation: [];
  goHome: [];
  importForm: [];
  exportForm: [];
  toggleFormOnly: [];
  toggleWebComponent: [];
  openSettings: [];
}>();
const mode = defineModel<'system' | 'light' | 'dark'>('mode', { required: true });
const navigationLabel = computed(() => (props.sidebarOpen ? 'Hide navigation' : 'Show navigation'));
const navigationIcon = computed(() => (props.sidebarOpen ? MenuFoldOutlined : MenuUnfoldOutlined));
const formOnlyLabel = computed(() => (props.formOnly ? 'Show full app' : 'Show form only'));
const formOnlyIcon = computed(() => (props.formOnly ? FullscreenOutlined : FullscreenExitOutlined));
const hostLabel = computed(() =>
  props.useWebComponent ? 'Use Vue renderer' : 'Use web component',
);
const iconColor = computed(() => (props.dark ? '#f9fafb' : '#111827'));
const themePlacement = computed(() => (props.rtl ? 'bottomLeft' : 'bottomRight'));
const navigationTrigger = ref<InstanceType<typeof Button>>();
const settingsTrigger = ref<InstanceType<typeof Button>>();

defineExpose({
  focusNavigation: () => navigationTrigger.value?.$el.focus(),
  focusSettings: () => settingsTrigger.value?.$el.focus(),
});
</script>
