<template>
  <VDialog
    :model-value="open"
    :aria-label="title"
    max-width="28rem"
    @update:model-value="!$event && emit('cancel')"
    @after-leave="emit('after-leave')"
  >
    <VCard :title="title" @keydown.esc.stop.prevent="emit('cancel')">
      <VCardText>{{ message }}</VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="emit('cancel')">{{ t('confirm.decline', 'Cancel') }}</VBtn>
        <VBtn color="error" @click="emit('confirm')">{{ t('confirm.accept', 'Confirm') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import { VBtn, VCard, VCardActions, VCardText, VDialog, VSpacer } from 'vuetify/components';

const props = defineProps<{
  open: boolean;
  operation: 'typeChange' | 'delete';
  message?: string;
}>();
const emit = defineEmits<{ cancel: []; confirm: []; 'after-leave': [] }>();
const t = useTranslator();

const defaults = {
  typeChange: {
    title: 'Change value type?',
    message: 'Changing the type will discard the current value.',
  },
  delete: {
    title: 'Delete value?',
    message: 'Delete the selected value?',
  },
};
const title = computed(() =>
  t.value(`confirm.${props.operation}.title`, defaults[props.operation].title),
);
const message = computed(
  () =>
    props.message ??
    t.value(`confirm.${props.operation}.message`, defaults[props.operation].message),
);
</script>
