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
        :attach="dialog"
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
      <ActionTooltip v-else-if="errors && hasErrors" v-slot="{ activator }" :label="errors">
        <VBtn
          v-bind="activator"
          icon="mdi-alert-circle-outline"
          variant="text"
          density="compact"
          size="small"
          color="error"
          :aria-label="label"
          @click.stop
        />
      </ActionTooltip>
    </template>
  </CellFeedbackFrame>
</template>
<script setup lang="ts">
import { VBtn, VCard, VCardText, VOverlay } from 'vuetify/components';
import { computed, useTemplateRef } from 'vue';
import ActionTooltip from '../components/ActionTooltip.vue';
import {
  CellErrorSummary,
  CellFeedbackFrame,
  useCellErrorFeedback,
} from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps<{ errors?: string; errorCount?: number; errorId?: string }>();
const { hasErrors, usesPopover, multiple, expanded, summary, label } = useCellErrorFeedback(props);
const trigger = useTemplateRef<InstanceType<typeof VBtn>>('trigger');
const dialog = computed(
  () => (trigger.value?.$el as HTMLElement | undefined)?.closest('dialog') ?? false,
);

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
/* Plain fields reserve vertical space for form labels. Single-line cells use the column header. */
:deep(.v-field.v-field--variant-plain:not(:has(textarea))) {
  --v-field-input-padding-top: 0px;
  --v-field-input-padding-bottom: 0px;
}
:deep(
  .v-field.v-field--variant-plain:not(:has(textarea))
    :is(.v-field__clearable, .v-field__append-inner, .v-field__prepend-inner)
) {
  align-items: center;
  padding-block: 0;
}
.jsonforms-vuetify-cell-invalid :deep(.v-field) {
  --v-field-border-opacity: 1;
  color: rgb(var(--v-theme-error));
}
</style>
