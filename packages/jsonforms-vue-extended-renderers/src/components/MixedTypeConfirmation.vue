<template>
  <component
    v-if="surface"
    :is="surface"
    open
    :anchor="surfaceAnchor"
    :title="title"
    :message="message"
    :cancel-label="translate('confirm.decline', 'Cancel')"
    :confirm-label="translate('confirm.accept', 'Confirm')"
    @cancel="emit('cancel')"
    @confirm="emit('confirm')"
  />
  <dialog
    v-else
    ref="dialog"
    class="jsonforms-mixed-confirmation"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="`${id}-message`"
    @cancel.prevent="emit('cancel')"
    @keydown.stop
  >
    <h2 :id="`${id}-title`">{{ title }}</h2>
    <p :id="`${id}-message`">
      {{ message }}
    </p>
    <div class="jsonforms-mixed-confirmation-actions" :class="{ native: !button }">
      <component
        :is="button ?? 'button'"
        v-bind="cancelProps ?? { type: 'button' }"
        autofocus
        @click="emit('cancel')"
      >
        {{ translate('confirm.decline', 'Cancel') }}
      </component>
      <component
        :is="button ?? 'button'"
        v-bind="confirmProps ?? { type: 'button' }"
        @click="emit('confirm')"
      >
        {{ translate('confirm.accept', 'Confirm') }}
      </component>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, onBeforeUnmount, onMounted, ref, type Component } from 'vue';

const props = defineProps<{
  id: string;
  operation?: 'branchChange' | 'delete';
  titleText?: string;
  messageText?: string;
  surface?: Component;
  surfaceAnchor?: HTMLElement;
  button?: Component;
  cancelProps?: Record<string, unknown>;
  confirmProps?: Record<string, unknown>;
}>();
const emit = defineEmits<{ cancel: []; confirm: [] }>();
const translate = useTranslator();
const messages = {
  branchChange: {
    title: 'Change selection?',
    message: 'Changing the selection will discard the current branch details.',
  },
  typeChange: {
    title: 'Change value type?',
    message: 'Changing the type will discard the current value.',
  },
  delete: {
    title: 'Delete this value?',
    message: 'The value will be removed. This cannot be undone from here.',
  },
};
const operation = computed(() => props.operation ?? 'typeChange');
const title = computed(
  () =>
    props.titleText ??
    translate.value(`confirm.${operation.value}.title`, messages[operation.value].title),
);
const message = computed(
  () =>
    props.messageText ??
    translate.value(`confirm.${operation.value}.message`, messages[operation.value].message),
);
const dialog = ref<HTMLDialogElement>();

onMounted(() => {
  dialog.value?.showModal?.();
});
onBeforeUnmount(() => {
  dialog.value?.close?.();
});
</script>

<style scoped>
.jsonforms-mixed-confirmation {
  max-inline-size: min(28rem, calc(100vw - 2rem));
  padding: 1.25rem;
  border: 1px solid currentColor;
  border-radius: var(--ant-border-radius, 0.5rem);
  background: var(--jsonforms-card-surface, rgb(var(--v-theme-surface, 255, 255, 255)));
  color: var(--jsonforms-card-foreground, rgb(var(--v-theme-on-surface, 28, 28, 28)));
  font: inherit;
}

.jsonforms-mixed-confirmation::backdrop {
  background: rgb(0 0 0 / 40%);
}

.jsonforms-mixed-confirmation h2 {
  font-size: var(--ant-font-size-lg, 1.125rem);
  font-weight: 600;
}

.jsonforms-mixed-confirmation-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-block-start: 1rem;
}

.jsonforms-mixed-confirmation-actions.native button {
  padding: 0.375rem 0.75rem;
  background: transparent;
  color: inherit;
  border: 1px solid currentColor;
  border-radius: var(--ant-border-radius, 0.25rem);
  cursor: pointer;
}
</style>
