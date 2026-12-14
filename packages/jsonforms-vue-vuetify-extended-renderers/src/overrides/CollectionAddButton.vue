<template>
  <VTooltip location="bottom">
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        icon
        variant="text"
        elevation="0"
        small
        :aria-label="label"
        :disabled="disabled"
        @click="$emit('add')"
        ><VIcon :icon="icon"
      /></VBtn>
    </template>
    {{ tooltip }}
  </VTooltip>
</template>
<script setup lang="ts">
import type { IconValue } from '@jsonforms/vue-vuetify';
import { VBtn, VIcon, VTooltip } from 'vuetify/components';
defineProps<{ label?: string; tooltip?: string; disabled: boolean; icon: IconValue }>();
defineEmits<{ add: [] }>();
</script>
