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
    <Space class="topbar-actions" :size="compact ? 0 : 'small'">
      <Tooltip title="Import form">
        <Button
          type="text"
          shape="circle"
          :size="actionSize"
          aria-label="Import form"
          @click="emit('importForm')"
        >
          <template #icon><UploadOutlined /></template>
        </Button>
      </Tooltip>
      <Tooltip v-if="hasExample" title="Export form">
        <Button
          type="text"
          shape="circle"
          :size="actionSize"
          aria-label="Export form"
          @click="emit('exportForm')"
        >
          <template #icon><DownloadOutlined /></template>
        </Button>
      </Tooltip>
      <Tooltip v-if="hasExample" :title="formOnlyLabel">
        <Button
          type="text"
          shape="circle"
          :size="actionSize"
          :aria-label="formOnlyLabel"
          :aria-pressed="formOnly"
          @click="emit('toggleFormOnly')"
        >
          <template #icon><component :is="formOnlyIcon" /></template>
        </Button>
      </Tooltip>
      <Tooltip v-if="hasExample" :title="hostLabel">
        <Button
          :type="useWebComponent ? 'primary' : 'text'"
          shape="circle"
          :size="actionSize"
          :aria-label="hostLabel"
          :aria-pressed="useWebComponent"
          @click="emit('toggleWebComponent')"
        >
          <template #icon
            ><WebComponentLogo :animate="useWebComponent" :on-surface-color="iconColor"
          /></template>
        </Button>
      </Tooltip>
      <Tooltip title="GitHub">
        <Button
          type="text"
          shape="circle"
          :size="actionSize"
          aria-label="GitHub"
          href="https://github.com/kchobantonov/jsonforms-vue-renderers"
          rel="noopener"
          target="_blank"
        >
          <template #icon><GithubOutlined /></template>
        </Button>
      </Tooltip>
      <Popover title="Theme mode" trigger="click" :placement="themePlacement">
        <template #content>
          <Segmented v-model:value="mode" :options="modeOptions" />
        </template>
        <Button
          type="text"
          shape="circle"
          :size="actionSize"
          aria-label="Customize theme"
          title="Customize theme"
        >
          <template #icon><BgColorsOutlined /></template>
        </Button>
      </Popover>
      <Tooltip v-if="!formOnly" title="Settings">
        <Button
          ref="settingsTrigger"
          type="text"
          shape="circle"
          :size="actionSize"
          aria-label="Settings"
          :aria-expanded="settingsOpen"
          @click="emit('openSettings')"
        >
          <template #icon><SettingOutlined /></template>
        </Button>
      </Tooltip>
    </Space>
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
import {
  demoModeOptions as modeOptions,
  WebComponentLogo,
} from '@chobantonov/jsonforms-vue-demo-common';
import { Button, Popover, Segmented, Space, Tooltip } from 'ant-design-vue';
import { computed, ref } from 'vue';
import AntDesignVueLogo from '../assets/AntDesignVueLogo.vue';

const props = defineProps<{
  sidebarOpen: boolean;
  settingsOpen: boolean;
  formOnly: boolean;
  hasExample: boolean;
  compact: boolean;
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
const iconColor = computed(() => (props.dark || props.useWebComponent ? '#f9fafb' : '#111827'));
const actionSize = computed(() => (props.compact ? 'middle' : 'large'));
const themePlacement = computed(() => (props.rtl ? 'bottomLeft' : 'bottomRight'));
const navigationTrigger = ref<InstanceType<typeof Button>>();
const settingsTrigger = ref<InstanceType<typeof Button>>();

defineExpose({
  focusNavigation: () => navigationTrigger.value?.$el.focus(),
  focusSettings: () => settingsTrigger.value?.$el.focus(),
});
</script>
