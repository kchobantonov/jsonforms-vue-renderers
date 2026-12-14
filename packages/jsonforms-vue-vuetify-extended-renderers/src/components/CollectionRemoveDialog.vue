<template>
  <VDialog
    :model-value="removal.isConfirming.value"
    :aria-label="removal.confirmation.value.title"
    max-width="600"
    @update:model-value="(open) => !open && removal.cancelRemoval()"
    @after-leave="() => removal.restoreFocus()"
  >
    <VCard>
      <VCardTitle>{{ removal.confirmation.value.title }}</VCardTitle>
      <VCardText>{{ removal.confirmation.value.message }}</VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn variant="text" autofocus @click="removal.cancelRemoval">
          {{ removal.confirmation.value.cancel }}
        </VBtn>
        <VBtn variant="text" @click="removal.confirmRemoval">
          {{ removal.confirmation.value.accept }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import type { useArrayRowRemoval } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VCardTitle,
  VDialog,
  VSpacer,
} from 'vuetify/components';

defineProps<{ removal: ReturnType<typeof useArrayRowRemoval> }>();
</script>
