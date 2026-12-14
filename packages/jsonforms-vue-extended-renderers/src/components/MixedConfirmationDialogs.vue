<template>
  <template v-for="dialog in dialogs" :key="dialog.operation">
    <template v-if="insideBrowserDialog">
      <MixedTypeConfirmation
        v-if="dialog.open"
        :id="`${id}-${dialog.operation}`"
        :title-text="dialog.title"
        :message-text="dialog.message"
        :button="buttons.component"
        :cancel-props="buttons.cancel"
        :confirm-props="buttons.remove"
        @cancel="dialog.cancel"
        @confirm="dialog.confirm"
      />
    </template>
    <component
      v-else
      :is="surface"
      :open="dialog.open"
      :title="dialog.title"
      :message="dialog.message"
      :cancel-label="cancelLabel"
      :confirm-label="confirmLabel"
      @cancel="dialog.cancel"
      @confirm="dialog.confirm"
      @closed="afterClose(dialog.operation)"
    />
  </template>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import type { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, watch, type Component } from 'vue';
import MixedTypeConfirmation from './MixedTypeConfirmation.vue';
import type { RowDetailButtons } from './rowDetailButtons';

type Operation = 'typeChange' | 'delete';
const props = defineProps<{
  id: string;
  scope?: HTMLElement | null;
  surface: Component;
  buttons: Pick<RowDetailButtons, 'component' | 'cancel' | 'remove'>;
  model: Pick<
    ReturnType<typeof useMixedControl>,
    | 'needsConfirmation'
    | 'needsDeleteConfirmation'
    | 'deleteConfirmationMessage'
    | 'confirmTypeChange'
    | 'cancelTypeChange'
    | 'confirmDelete'
    | 'cancelDelete'
    | 'focusSelector'
  >;
}>();
const translate = useTranslator();
const insideBrowserDialog = computed(() => !!props.scope?.closest('dialog'));
const cancelLabel = computed(() => translate.value('confirm.decline', 'Cancel'));
const confirmLabel = computed(() => translate.value('confirm.accept', 'Confirm'));
const dialogs = computed(() => [
  {
    operation: 'typeChange' as const,
    open: props.model.needsConfirmation.value,
    confirm: props.model.confirmTypeChange,
    cancel: props.model.cancelTypeChange,
    title: translate.value('confirm.typeChange.title', 'Change value type?'),
    message: translate.value(
      'confirm.typeChange.message',
      'Changing the type will discard the current value.',
    ),
  },
  {
    operation: 'delete' as const,
    open: props.model.needsDeleteConfirmation.value,
    confirm: props.model.confirmDelete,
    cancel: props.model.cancelDelete,
    title: translate.value('confirm.delete.title', 'Delete value?'),
    message: props.model.deleteConfirmationMessage.value,
  },
]);

function afterClose(operation: Operation) {
  if (operation === 'typeChange' && !props.model.needsConfirmation.value)
    props.model.focusSelector();
}

watch(
  () => props.model.needsConfirmation.value,
  (open) => {
    if (!open && insideBrowserDialog.value) afterClose('typeChange');
  },
  { flush: 'post' },
);
</script>
