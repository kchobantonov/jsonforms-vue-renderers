<script setup lang="ts">
defineProps<{
  feedback?: { message: string; complete: boolean };
  title: string;
}>();

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <v-dialog
    :model-value="!!feedback"
    :aria-label="title"
    max-width="500"
    @update:model-value="!$event && emit('close')"
  >
    <v-card>
      <v-card-title>{{ title }}</v-card-title>
      <v-card-text role="status">{{ feedback?.message }}</v-card-text>
      <v-card-actions v-if="feedback?.complete">
        <v-spacer />
        <v-btn @click="emit('close')">OK</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
