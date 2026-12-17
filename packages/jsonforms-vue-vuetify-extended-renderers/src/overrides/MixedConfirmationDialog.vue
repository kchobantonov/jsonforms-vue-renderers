<template>
  <VDialog
    :model-value="open"
    :attach="attach"
    :aria-label="title"
    :aria-describedby="messageId"
    max-width="28rem"
    @update:model-value="!$event && emit('cancel')"
    @after-enter="cancel?.$el.focus({ preventScroll: true })"
    @after-leave="emit('closed')"
  >
    <VCard :title="title" @keydown.esc.stop.prevent="emit('cancel')">
      <VCardText :id="messageId">{{ message }}</VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn ref="cancel" variant="text" autofocus @click="emit('cancel')">{{ cancelLabel }}</VBtn>
        <VBtn color="error" variant="flat" @click="emit('confirm')">{{ confirmLabel }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import { computed, useId, useTemplateRef } from 'vue';
import { VBtn, VCard, VCardActions, VCardText, VDialog, VSpacer } from 'vuetify/components';

const messageId = useId();
const cancel = useTemplateRef<InstanceType<typeof VBtn>>('cancel');
const props = defineProps<{
  open: boolean;
  anchor?: HTMLElement;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
}>();
const attach = computed(() => {
  const anchor = props.anchor;
  const root = anchor?.getRootNode();
  if (!(root instanceof ShadowRoot)) return;
  return Array.from(root.children).find((element) => element.contains(anchor ?? null));
});
const emit = defineEmits<{ cancel: []; confirm: []; closed: [] }>();
</script>
