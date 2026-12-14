<template>
  <Dialog v-model:open="open">
    <DialogContent class="settings-drawer" @close-auto-focus.prevent="emit('restoreFocus')">
      <DialogHeader>
        <div>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription
            >Change the demo layout and how the form is rendered.</DialogDescription
          >
        </div>
        <DialogClose as-child>
          <Button type="button" variant="ghost" size="icon" aria-label="Close settings">
            <XIcon aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogHeader>
      <div class="settings-section"><DemoThemeMode v-model="mode" /></div>
      <DemoSettingsSelect
        :model-value="layout"
        label="Demo layout"
        :options="demoLayoutOptions"
        @update:model-value="layout = $event === 'demo-and-data' ? $event : ''"
      />
      <div class="settings-section">
        <label for="settings-rtl" class="settings-option">
          <Checkbox
            id="settings-rtl"
            :model-value="rtl"
            @update:model-value="rtl = $event === true"
          />
          RTL direction
        </label>
      </div>
      <DemoSettingsSelect v-model="locale" label="Locale" :options="localeOptions" />
      <DemoSettingsSelect
        v-model="validationMode"
        label="Validation"
        :options="demoValidationOptions"
      />
      <RendererToggles
        v-model:readonly="readonly"
        :settings="{ ...settings, ...arraySettings }"
        @change="(key, value) => emit('updateSetting', key, value)"
      />
      <div class="settings-section">
        <label for="filter-error-keywords">Filter error keywords before touch</label>
        <Input
          id="filter-error-keywords"
          v-model="filterKeywords"
          :disabled="!settings.enableFilterErrorsBeforeTouch"
          placeholder="required, minLength, pattern"
        />
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import type { ValidationMode } from '@jsonforms/core';
import {
  demoLayoutOptions,
  demoLocaleOptions,
  demoValidationOptions,
  type useDemoWorkspaceForm,
} from '@chobantonov/jsonforms-vue-demo-common';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { XIcon } from '@lucide/vue';
import DemoSettingsSelect from './DemoSettingsSelect.vue';
import DemoThemeMode from './DemoThemeMode.vue';
import RendererToggles from './RendererToggles.vue';

type Workspace = ReturnType<typeof useDemoWorkspaceForm>;
type Settings = Workspace['settings'];
type ToggleKey = Exclude<keyof Settings, 'filterErrorKeywordsBeforeTouch'>;
defineProps<{ settings: Readonly<Settings>; arraySettings: Workspace['arraySettings']['value'] }>();
const emit = defineEmits<{ restoreFocus: []; updateSetting: [key: ToggleKey, value: boolean] }>();
const open = defineModel<boolean>('open', { required: true });
const mode = defineModel<'system' | 'light' | 'dark'>('mode', { required: true });
const layout = defineModel<'' | 'demo-and-data'>('layout', { required: true });
const rtl = defineModel<boolean>('rtl', { required: true });
const locale = defineModel<string>('locale', { required: true });
const validationMode = defineModel<ValidationMode>('validationMode', { required: true });
const readonly = defineModel<boolean>('readonly', { required: true });
const filterKeywords = defineModel<string>('filterKeywords', { required: true });
const localeOptions = demoLocaleOptions();
</script>
