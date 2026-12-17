<template>
  <Dialog v-model:open="state.open">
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
      <div class="settings-section"><DemoThemeMode v-model="state.mode" /></div>
      <DemoSettingsSelect
        :model-value="state.layout"
        label="Demo layout"
        :options="demoLayoutOptions"
        @update:model-value="state.layout = $event === 'demo-and-data' ? $event : ''"
      />
      <div class="settings-section">
        <label for="settings-rtl" class="settings-option">
          <Checkbox
            id="settings-rtl"
            :model-value="state.rtl"
            @update:model-value="state.rtl = $event === true"
          />
          RTL direction
        </label>
      </div>
      <DemoSettingsSelect v-model="state.locale" label="Locale" :options="localeOptions" />
      <DemoSettingsSelect
        v-model="state.validationMode"
        label="Validation"
        :options="demoValidationOptions"
      />
      <RendererToggles
        v-model:readonly="state.readonly"
        :settings="settings"
        @change="(key, value) => emit('updateSetting', key, value)"
      />
      <div class="settings-section">
        <label for="filter-error-keywords">Filter error keywords before touch</label>
        <Input
          id="filter-error-keywords"
          v-model="state.filterKeywords"
          :disabled="!settings.enableFilterErrorsBeforeTouch"
          placeholder="required, minLength, pattern"
        />
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import {
  demoLayoutOptions,
  demoLocaleOptions,
  demoValidationOptions,
  type DemoRendererConfig,
  type DemoRendererToggle,
  type DemoSettingsState,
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

defineProps<{ state: DemoSettingsState; settings: Readonly<DemoRendererConfig> }>();
const emit = defineEmits<{
  restoreFocus: [];
  updateSetting: [key: DemoRendererToggle, value: boolean];
}>();
const localeOptions = demoLocaleOptions;
</script>
