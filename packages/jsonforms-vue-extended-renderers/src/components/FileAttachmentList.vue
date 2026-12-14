<template>
  <ul v-if="names.length" class="jsonforms-file-attachments" aria-label="Attachments">
    <li v-for="(name, index) in names" :key="index">
      <span tabindex="0" :title="name">{{ name }}</span>
      <slot
        v-if="removable"
        name="remove"
        :label="translate('file.removeAttachment', `Remove ${name}`, { name, number: index + 1 })"
        :remove="() => emit('remove', index)"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';

defineProps<{ names: string[]; removable: boolean }>();
const emit = defineEmits<{ remove: [index: number] }>();
const translate = useTranslator();
</script>

<style src="./fileAttachmentList.css"></style>
