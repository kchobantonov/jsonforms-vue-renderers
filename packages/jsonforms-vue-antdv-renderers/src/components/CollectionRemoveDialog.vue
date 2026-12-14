<template>
  <Modal
    :open="removal.isConfirming.value"
    :get-container="false"
    :title="removal.confirmation.value.title"
    :ok-text="removal.confirmation.value.accept"
    :cancel-text="removal.confirmation.value.cancel"
    :ok-button-props="{ danger: true }"
    :focus-trigger-after-close="false"
    :after-close="() => removal.restoreFocus()"
    @ok="removal.confirmRemoval"
    @cancel="removal.cancelRemoval"
  >
    {{ removal.confirmation.value.message }}
  </Modal>
</template>

<script setup lang="ts">
import type { useArrayRowRemoval } from '@chobantonov/jsonforms-vue-renderer-common';
import { Modal } from 'ant-design-vue';

defineProps<{ removal: ReturnType<typeof useArrayRowRemoval> }>();
</script>
