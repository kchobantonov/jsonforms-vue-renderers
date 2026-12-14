<template>
  <div class="jsonforms-vuetify-cell" :class="{ 'jsonforms-vuetify-cell-invalid': hasErrors }">
    <div class="jsonforms-vuetify-cell-control"><slot /></div>
    <v-tooltip v-if="hasErrors" location="top" :text="errors">
      <template #activator="{ props: activatorProps }"
        ><v-btn
          v-bind="activatorProps"
          icon="mdi-alert-circle-outline"
          variant="text"
          density="compact"
          size="small"
          color="error"
          :aria-label="`Validation error: ${errors}`"
      /></template>
    </v-tooltip>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { VBtn, VTooltip } from 'vuetify/components';
const props = defineProps<{ errors?: string }>();
const hasErrors = computed(() => !!props.errors?.trim());
</script>
<style scoped>
.jsonforms-vuetify-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.25rem;
}
.jsonforms-vuetify-cell-control {
  min-width: 0;
  flex: 1;
}
.jsonforms-vuetify-cell-control :deep(.jsonforms-file-attachments) {
  flex-wrap: wrap;
}
.jsonforms-vuetify-cell-invalid :deep(.v-field) {
  --v-field-border-opacity: 1;
  color: rgb(var(--v-theme-error));
}
</style>
