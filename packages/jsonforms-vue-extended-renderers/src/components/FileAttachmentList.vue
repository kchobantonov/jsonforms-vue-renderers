<template>
  <ul
    v-if="names.length"
    class="jsonforms-file-attachments"
    role="list"
    :aria-label="label || translate('file.attachments', 'Attachments')"
  >
    <li v-for="(name, index) in names" :key="index">
      <span tabindex="0" :title="name">{{ name }}</span>
      <slot
        v-if="typeof removable === 'function' ? removable(index) : removable"
        name="remove"
        :label="translate('file.removeAttachment', `Remove ${name}`, { name, number: index + 1 })"
        :remove="() => emit('remove', index)"
      />
    </li>
  </ul>
  <span
    v-else-if="inspection"
    role="group"
    :aria-label="label || translate('file.attachments', 'Attachments')"
    tabindex="0"
  >
    {{ translate('file.noAttachments', 'No attachments') }}
  </span>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';

defineProps<{
  names: string[];
  removable: boolean | ((index: number) => boolean);
  label?: string;
  inspection?: boolean;
}>();
const emit = defineEmits<{ remove: [index: number] }>();
const translate = useTranslator();
</script>

<style src="./fileAttachmentList.css"></style>
