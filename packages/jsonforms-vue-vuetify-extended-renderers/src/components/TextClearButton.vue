<template>
  <VBtn
    icon
    variant="text"
    rounded="circle"
    :size="compact ? 24 : 28"
    type="button"
    data-jsonforms-text-clear
    :aria-label="label ?? t('control.clearValue', 'Clear value')"
    @keydown.enter.space.stop
    @mousedown.prevent.stop
    @click.stop="clear"
  >
    <VIcon :icon="icon ?? '$clear'" :size="20" />
  </VBtn>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { VBtn, VIcon } from 'vuetify/components';

defineProps<{
  icon?: InstanceType<typeof VIcon>['$props']['icon'];
  compact?: boolean;
  label?: string;
}>();
const emit = defineEmits<{
  clear: [HTMLInputElement | HTMLTextAreaElement | null, HTMLElement | null];
}>();
const t = useTranslator();

function clear(event: MouseEvent) {
  const button = event.currentTarget as HTMLElement;
  const field = button.closest<HTMLElement>('.v-field') ?? button.closest<HTMLElement>('.v-input');
  emit(
    'clear',
    field?.querySelector<HTMLInputElement>(
      'input:is([type="radio"], [type="checkbox"]):checked:not(:disabled)',
    ) ??
      field?.querySelector('input:not([type="hidden"], :disabled), textarea:not(:disabled)') ??
      null,
    field,
  );
}
</script>
