<template>
  <Modal
    :open="open"
    :get-container="false"
    :title="title"
    :ok-text="confirmLabel"
    :cancel-text="cancelLabel"
    :ok-button-props="{ danger: true }"
    :focus-trigger-after-close="false"
    :after-close="() => emit('closed')"
    @ok="emit('confirm')"
    @cancel="emit('cancel')"
  >
    {{ message }}
  </Modal>
</template>

<script setup lang="ts">
import { Modal } from 'ant-design-vue';

defineProps<{
  open: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
}>();
const emit = defineEmits<{ confirm: []; cancel: []; closed: [] }>();
</script>
