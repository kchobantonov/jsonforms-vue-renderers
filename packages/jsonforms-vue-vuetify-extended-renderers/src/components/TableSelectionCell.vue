<template>
  <component
    v-if="width"
    :is="header ? 'th' : 'td'"
    :scope="header ? 'col' : undefined"
    data-row-selection
    class="pa-0"
    :style="{ width: width + 'px' }"
    @click.stop
  >
    <VCheckboxBtn
      class="justify-center"
      density="comfortable"
      :aria-label="label"
      :model-value="checked"
      :indeterminate="indeterminate"
      :disabled="disabled"
      @update:model-value="emit('change', $event === true)"
    />
  </component>
</template>

<script setup lang="ts">
import { VCheckboxBtn } from 'vuetify/components';

defineProps<{
  width: number;
  header?: boolean;
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
}>();
const emit = defineEmits<{ change: [checked: boolean] }>();
</script>
