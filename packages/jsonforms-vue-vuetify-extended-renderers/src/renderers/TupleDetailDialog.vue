<template>
  <VDialog
    class="jsonforms-vuetify-tuple-dialog"
    :model-value="open"
    :aria-label="title"
    max-width="36rem"
    @update:model-value="!$event && $emit('dismiss')"
    @after-leave="$emit('afterClose')"
  >
    <VCard :title="title" @keydown.esc.stop="!$event.defaultPrevented && $emit('dismiss')">
      <VCardText><slot /></VCardText>
      <VCardActions class="jsonforms-tuple-detail-actions">
        <VBtn
          v-if="showClear"
          :disabled="clearDisabled"
          :title="clearTitle"
          @click="$emit('clear')"
        >
          {{ clearLabel }}
        </VBtn>
        <VSpacer />
        <VBtn @click="$emit('dismiss')">{{ cancelLabel }}</VBtn>
        <VBtn color="primary" variant="flat" :disabled="applyDisabled" @click="$emit('apply')">
          {{ applyLabel }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import { VBtn, VCard, VCardActions, VCardText, VDialog, VSpacer } from 'vuetify/components';
import type { TupleDialogProps } from '@chobantonov/jsonforms-vue-extended-renderers';

defineProps<TupleDialogProps>();
defineEmits<{ dismiss: []; afterClose: []; apply: []; clear: [] }>();
</script>
