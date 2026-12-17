<template>
  <DemoDrawer
    v-model:open="state.open"
    :placement="state.rtl ? 'left' : 'right'"
    title="Settings"
    width="min(30rem, 94vw)"
    @restore-focus="emit('restoreFocus')"
  >
    <p>Change the demo layout and how the form is rendered.</p>
    <div class="settings-section">
      <span id="settings-mode-label" class="settings-caption">Mode</span>
      <Segmented
        v-model:value="state.mode"
        aria-labelledby="settings-mode-label"
        :options="demoModeOptions"
      />
    </div>
    <div class="settings-section">
      <label class="settings-caption" for="settings-direction">RTL direction</label>
      <Switch
        id="settings-direction"
        v-model:checked="state.rtl"
        checked-children="RTL"
        un-checked-children="LTR"
      />
    </div>
    <div class="settings-section">
      <label class="settings-caption" for="settings-locale">Locale</label>
      <Select
        class="settings-field"
        id="settings-locale"
        v-model:value="state.locale"
        :options="localeOptions"
      />
    </div>
    <div class="settings-section">
      <label class="settings-caption" for="settings-validation">Validation</label>
      <Select
        class="settings-field"
        id="settings-validation"
        v-model:value="state.validationMode"
        :options="demoValidationOptions"
      />
    </div>
    <div class="settings-section">
      <label class="settings-caption" for="settings-layout">Demo layout</label>
      <Select
        class="settings-field"
        id="settings-layout"
        v-model:value="state.layout"
        :options="demoLayoutOptions"
      />
    </div>
    <div class="settings-section">
      <Checkbox v-model:checked="state.readonly">Read-only</Checkbox>
      <Checkbox
        v-for="option in rendererToggles"
        :key="option.key"
        :checked="settings[option.key]"
        @update:checked="emit('updateSetting', option.key, $event)"
      >
        {{ option.label }}
      </Checkbox>
    </div>
    <div class="settings-section">
      <label class="settings-caption" for="filter-error-keywords"
        >Filter error keywords before touch</label
      >
      <Input
        class="settings-field"
        id="filter-error-keywords"
        v-model:value="state.filterKeywords"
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
  demoRendererToggles as rendererToggles,
  type DemoRendererConfig,
  type DemoRendererToggle,
  type DemoSettingsState,
  demoModeOptions,
  demoValidationOptions,
} from '@chobantonov/jsonforms-vue-demo-common';
import DemoDrawer from './DemoDrawer.vue';

defineProps<{ state: DemoSettingsState; settings: Readonly<DemoRendererConfig> }>();
const emit = defineEmits<{
  restoreFocus: [];
  updateSetting: [key: DemoRendererToggle, value: boolean];
}>();
const localeOptions = demoLocaleOptions;
</script>

<style scoped>
.settings-section {
  display: grid;
  justify-items: start;
  gap: 0.65rem;
  padding-block: 0.75rem;
}

.settings-caption {
  font-weight: 600;
}

.settings-field {
  width: 100%;
}
</style>
