<template>
  <div class="jsonforms-vuetify-cell" :class="{ 'jsonforms-vuetify-cell-invalid': hasErrors }">
    <div class="jsonforms-vuetify-cell-control"><slot /></div>
    <VOverlay
      v-if="hasErrors && usesPopover"
      v-model="expanded"
      location-strategy="connected"
      location="top"
      scroll-strategy="reposition"
      :scrim="false"
    >
      <template #activator="{ props: activatorProps, isActive }">
        <VBtn
          ref="trigger"
          v-bind="activatorProps"
          icon="mdi-alert-circle-outline"
          variant="text"
          density="compact"
          size="small"
          color="error"
          :aria-label="label"
          :aria-expanded="isActive"
          @click.stop
          @keydown.esc.stop="closeSummary"
        />
      </template>
      <VCard
        role="region"
        :aria-label="label"
        :title="multiple ? summary : undefined"
        @keydown.esc.stop="closeSummary"
      >
        <VCardText><CellErrorSummary :errors="errors" /></VCardText>
      </VCard>
    </VOverlay>
    <v-tooltip v-else-if="hasErrors" location="top" :text="errors" open-on-focus>
      <template #activator="{ props: activatorProps }"
        ><v-btn
          v-bind="activatorProps"
          icon="mdi-alert-circle-outline"
          variant="text"
          density="compact"
          size="small"
          color="error"
          :aria-label="label"
          @click.stop
      /></template>
    </v-tooltip>
  </div>
</template>
<script setup lang="ts">
import { VBtn, VCard, VCardText, VOverlay, VTooltip } from 'vuetify/components';
import { useTemplateRef } from 'vue';
import {
  CellErrorSummary,
  useCellErrorFeedback,
} from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps<{ errors?: string; errorCount?: number }>();
const { hasErrors, usesPopover, multiple, expanded, summary, label } = useCellErrorFeedback(props);
const trigger = useTemplateRef<InstanceType<typeof VBtn>>('trigger');

function closeSummary() {
  if (!expanded.value) return;
  expanded.value = false;
  trigger.value?.$el.focus();
}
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
