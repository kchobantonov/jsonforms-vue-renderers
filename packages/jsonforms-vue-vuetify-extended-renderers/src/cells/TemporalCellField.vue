<template>
  <ClearableField density="compact" hide-details v-bind="fieldProps">
    <template #prepend-inner>
      <VMenu
        v-model="open"
        :close-on-content-click="false"
        transition="scale-transition"
        v-bind="menuProps"
      >
        <template #activator="{ props }">
          <slot name="activator" :props="props" />
        </template>
        <slot />
      </VMenu>
    </template>
  </ClearableField>
</template>

<script setup lang="ts">
import { VMenu } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';

defineProps<{ fieldProps: Record<string, unknown>; menuProps: Record<string, unknown> }>();
const open = defineModel<boolean>('open', { required: true });
</script>
