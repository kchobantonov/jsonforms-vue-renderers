<template>
  <DemoDrawer
    v-model:open="open"
    :placement="rtl ? 'left' : 'right'"
    title="Settings"
    width="min(30rem, 94vw)"
    @restore-focus="emit('restoreFocus')"
  >
    <p>Change the demo layout and how the form is rendered.</p>
    <div class="settings-section">
      <span id="settings-mode-label">Mode</span>
      <Segmented
        v-model:value="mode"
        aria-labelledby="settings-mode-label"
        :options="demoModeOptions"
      />
    </div>
    <div class="settings-section">
      <label for="settings-direction">RTL direction</label>
      <Switch
        id="settings-direction"
        v-model:checked="rtl"
        checked-children="RTL"
        un-checked-children="LTR"
      />
    </div>
    <div class="settings-section">
      <label for="settings-locale">Locale</label>
      <Select id="settings-locale" v-model:value="locale" :options="localeOptions" />
    </div>
    <div class="settings-section">
      <label for="settings-validation">Validation</label>
      <Select
        id="settings-validation"
        v-model:value="validationMode"
        :options="demoValidationOptions"
      />
    </div>
    <div class="settings-section">
      <label for="settings-layout">Demo layout</label>
      <Select id="settings-layout" v-model:value="layout" :options="demoLayoutOptions" />
    </div>
    <div class="settings-section">
      <Checkbox v-model:checked="readonly">Read-only</Checkbox>
      <Checkbox
        v-for="option in rendererToggles"
        :key="option.key"
        :checked="effectiveSettings[option.key]"
        @update:checked="emit('updateSetting', option.key, $event)"
      >
        {{ option.label }}
      </Checkbox>
    </div>
    <div class="settings-section">
      <label for="filter-error-keywords">Filter error keywords before touch</label>
      <Input
        id="filter-error-keywords"
        v-model:value="filterKeywords"
        placeholder="required, minLength, pattern"
        :disabled="!settings.enableFilterErrorsBeforeTouch"
      />
    </div>
  </DemoDrawer>
</template>

<script setup lang="ts">
import { Checkbox, Input, Segmented, Select, Switch } from 'ant-design-vue';
import {
  demoLayoutOptions,
  demoLocaleOptions,
  demoModeOptions,
  demoValidationOptions,
  type useDemoWorkspaceForm,
} from '@chobantonov/jsonforms-vue-demo-common';
import type { ValidationMode } from '@jsonforms/core';
import { computed } from 'vue';
import DemoDrawer from './DemoDrawer.vue';

const rendererToggles = [
  { key: 'hideRequiredAsterisk', label: 'Hide required asterisk' },
  { key: 'showUnfocusedDescription', label: 'Show unfocused description' },
  { key: 'restrict', label: 'Restrict' },
  { key: 'collapseNewItems', label: 'Collapse new array items' },
  { key: 'hideArraySummaryValidation', label: 'Hide array summary validation' },
  { key: 'initCollapsed', label: 'Collapse arrays initially' },
  { key: 'hideAvatar', label: 'Hide array item avatar' },
  { key: 'trim', label: 'Trim text values' },
  { key: 'breakHorizontal', label: 'Break horizontal layouts' },
  { key: 'enableFilterErrorsBeforeTouch', label: 'Enable filter errors before touch' },
  { key: 'allowAdditionalPropertiesIfMissing', label: 'Allow additional properties by default' },
  { key: 'hideCheckboxLabel', label: 'Hide checkbox labels' },
] as const;

type Workspace = ReturnType<typeof useDemoWorkspaceForm>;
type ToggleKey = (typeof rendererToggles)[number]['key'];

const props = defineProps<{
  settings: Readonly<Workspace['settings']>;
  arraySettings: Workspace['arraySettings']['value'];
}>();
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
const effectiveSettings = computed(() => ({ ...props.settings, ...props.arraySettings }));
</script>

<style scoped>
.settings-section {
  display: grid;
  justify-items: start;
  gap: 0.65rem;
  padding-block: 0.75rem;
}

.settings-section > label:not(.ant-checkbox-wrapper),
.settings-section > span {
  font-weight: 600;
}

.settings-section > .ant-select,
.settings-section > .ant-input {
  width: 100%;
}
</style>
