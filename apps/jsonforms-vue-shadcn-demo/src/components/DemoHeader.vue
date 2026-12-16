<template>
  <header class="topbar">
    <Button
      ref="menu"
      variant="ghost"
      size="icon"
      type="button"
      aria-label="Toggle navigation"
      title="Toggle navigation"
      :aria-expanded="sidebarOpen && !formOnly"
      :disabled="formOnly"
      @click="sidebarOpen = !sidebarOpen"
      ><MenuIcon aria-hidden="true"
    /></Button>
    <Button
      variant="ghost"
      class="brand"
      type="button"
      aria-label="JSON Forms shadcn-vue home"
      @click="emit('home')"
    >
      <span class="brand-mark"><ShadcnVueLogo /></span>
      <strong>JSON Forms Shadcn Vue</strong>
    </Button>
    <div class="topbar-actions">
      <Button
        variant="ghost"
        size="icon"
        type="button"
        aria-label="Import form"
        title="Import form"
        @click="fileInput?.click()"
      >
        <UploadIcon aria-hidden="true" />
      </Button>
      <Button
        v-if="hasExample"
        variant="ghost"
        size="icon"
        type="button"
        aria-label="Export form"
        title="Export form"
        @click="emit('exportForm')"
      >
        <DownloadIcon aria-hidden="true" />
      </Button>
      <input
        ref="fileInput"
        type="file"
        accept=".form.json,application/json"
        hidden
        @change="readFile"
      />
      <Button
        v-if="hasExample"
        variant="ghost"
        size="icon"
        type="button"
        :aria-label="formOnly ? 'Show full app' : 'Show form only'"
        :title="formOnly ? 'Show full app' : 'Show form only'"
        :aria-pressed="formOnly"
        @click="formOnly = !formOnly"
        ><PanelsTopLeftIcon aria-hidden="true"
      /></Button>
      <Button
        v-if="hasExample"
        :variant="useWebComponent ? 'secondary' : 'ghost'"
        size="icon"
        type="button"
        :aria-label="useWebComponent ? 'Use Vue renderer' : 'Use web component'"
        :title="useWebComponent ? 'Use Vue renderer' : 'Use web component'"
        :aria-pressed="useWebComponent"
        @click="useWebComponent = !useWebComponent"
      >
        <WebComponentLogo
          :animate="useWebComponent"
          :on-surface-color="dark ? '#f9fafb' : '#111827'"
        />
      </Button>
      <a
        class="jsonforms-shadcn-button jsonforms-shadcn-button-ghost jsonforms-shadcn-button-icon"
        aria-label="GitHub"
        title="GitHub"
        href="https://github.com/kchobantonov/jsonforms-vue-renderers"
        rel="noopener"
        target="_blank"
        ><GitForkIcon aria-hidden="true"
      /></a>
      <Popover v-model:open="themeOpen">
        <PopoverTrigger>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            aria-label="Customize theme"
            title="Customize theme"
          >
            <PaletteIcon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" :side-offset="8"
          ><DemoThemeMode v-model="mode"
        /></PopoverContent>
      </Popover>
      <Button
        v-if="!formOnly"
        ref="settingsButton"
        variant="ghost"
        size="icon"
        type="button"
        aria-label="Settings"
        title="Settings"
        @click="emit('settings')"
      >
        <SettingsIcon aria-hidden="true" />
      </Button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import {
  DownloadIcon,
  GitForkIcon,
  MenuIcon,
  PaletteIcon,
  PanelsTopLeftIcon,
  SettingsIcon,
  UploadIcon,
} from '@lucide/vue';
import ShadcnVueLogo from '../assets/ShadcnVueLogo.vue';
import { WebComponentLogo } from '@chobantonov/jsonforms-vue-demo-common';
import DemoThemeMode from './DemoThemeMode.vue';

defineProps<{ dark: boolean; hasExample: boolean }>();
const emit = defineEmits<{ home: []; importForm: [file: File]; exportForm: []; settings: [] }>();
const sidebarOpen = defineModel<boolean>('sidebarOpen', { required: true });
const formOnly = defineModel<boolean>('formOnly', { required: true });
const useWebComponent = defineModel<boolean>('useWebComponent', { required: true });
const mode = defineModel<'system' | 'light' | 'dark'>('mode', { required: true });
const themeOpen = ref(false);
const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const menu = useTemplateRef<InstanceType<typeof Button>>('menu');
const settingsButton = useTemplateRef<InstanceType<typeof Button>>('settingsButton');

function readFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (file) emit('importForm', file);
}

defineExpose({
  focusNavigation: () => menu.value?.$el.focus(),
  focusSettings: () => settingsButton.value?.$el.focus(),
});
</script>
