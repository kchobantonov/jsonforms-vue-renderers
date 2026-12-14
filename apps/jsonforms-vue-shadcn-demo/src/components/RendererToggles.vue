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

import {
  demoRendererToggles as rendererToggles,
  type DemoRendererToggle,
} from '@chobantonov/jsonforms-vue-demo-common';

defineProps<{ settings: Readonly<Record<DemoRendererToggle, boolean>> }>();
const readonly = defineModel<boolean>('readonly', { required: true });
const emit = defineEmits<{ change: [key: DemoRendererToggle, value: boolean] }>();
</script>
