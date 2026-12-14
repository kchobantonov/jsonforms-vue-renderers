<template>
  <VDialog
    :model-value="open"
    :aria-label="title"
    max-width="28rem"
    @update:model-value="!$event && emit('cancel')"
    @after-leave="emit('closed')"
  >
    <VCard :title="title" @keydown.esc.stop.prevent="emit('cancel')">
      <VCardText>{{ message }}</VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="emit('cancel')">{{ cancelLabel }}</VBtn>
        <VBtn color="error" @click="emit('confirm')">{{ confirmLabel }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import { VBtn, VCard, VCardActions, VCardText, VDialog, VSpacer } from 'vuetify/components';

defineProps<{
  open: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
}>();
const emit = defineEmits<{ cancel: []; confirm: []; closed: [] }>();
</script>
