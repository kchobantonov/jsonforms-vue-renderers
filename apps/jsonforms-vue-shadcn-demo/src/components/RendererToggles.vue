<template>
  <div class="settings-section toggles">
    <label for="demo-readonly">
      <Checkbox
        id="demo-readonly"
        :model-value="readonly"
        @update:model-value="readonly = $event === true"
      />
      Read-only
    </label>
    <label v-for="option in rendererToggles" :key="option.key" :for="option.key">
      <Checkbox
        :id="option.key"
        :model-value="settings[option.key]"
        @update:model-value="emit('change', option.key, $event === true)"
      />
      {{ option.label }}
    </label>
  </div>
</template>

<script setup lang="ts">
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';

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

type ToggleKey = (typeof rendererToggles)[number]['key'];

defineProps<{ settings: Readonly<Record<ToggleKey, boolean>> }>();
const readonly = defineModel<boolean>('readonly', { required: true });
const emit = defineEmits<{ change: [key: ToggleKey, value: boolean] }>();
</script>
