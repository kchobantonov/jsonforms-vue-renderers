<template>
  <CellFeedbackFrame
    :error-id="errorId"
    :errors="errors"
    class="jsonforms-vuetify-cell"
    :class="{ 'jsonforms-vuetify-cell-invalid': hasErrors }"
  >
    <slot />
    <template #feedback>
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
    </template>
  </CellFeedbackFrame>
</template>
<script setup lang="ts">
import { VBtn, VCard, VCardText, VOverlay, VTooltip } from 'vuetify/components';
import { useTemplateRef } from 'vue';
import {
  CellErrorSummary,
  CellFeedbackFrame,
  useCellErrorFeedback,
} from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps<{ errors?: string; errorCount?: number; errorId?: string }>();
const { hasErrors, usesPopover, multiple, expanded, summary, label } = useCellErrorFeedback(props);
const trigger = useTemplateRef<InstanceType<typeof VBtn>>('trigger');

function closeSummary() {
  if (!expanded.value) return;
  expanded.value = false;
  trigger.value?.$el.focus();
}
</script>
<style scoped>
:deep([data-cell-content] .jsonforms-file-attachments) {
  flex-wrap: wrap;
}
.jsonforms-vuetify-cell-invalid :deep(.v-field) {
  --v-field-border-opacity: 1;
  color: rgb(var(--v-theme-error));
}
</style>
