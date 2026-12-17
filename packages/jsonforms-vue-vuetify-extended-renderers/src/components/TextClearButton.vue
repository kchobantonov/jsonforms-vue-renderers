<template>
  <VBtn
    :icon="icon ?? '$clear'"
    variant="text"
    density="compact"
    :size="compact ? 'x-small' : 'small'"
    type="button"
    data-jsonforms-text-clear
    :aria-label="label ?? t('control.clearValue', 'Clear value')"
    @keydown.enter.space.stop
    @mousedown.prevent.stop
    @click.stop="clear"
  />
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { VBtn } from 'vuetify/components';

defineProps<{
  icon?: InstanceType<typeof VBtn>['$props']['icon'];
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
