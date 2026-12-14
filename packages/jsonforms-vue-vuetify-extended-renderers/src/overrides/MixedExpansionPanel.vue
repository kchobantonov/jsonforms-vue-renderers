<template>
  <VExpansionPanels
    :model-value="expanded ? 'mixed' : null"
    :mandatory="!collapsible"
    :multiple="false"
    @update:model-value="expanded = $event === 'mixed'"
  >
    <VExpansionPanel value="mixed">
      <div class="jsonforms-vuetify-mixed-header">
        <slot name="selector" />
        <VLabel v-if="label" class="jsonforms-vuetify-mixed-label" :for="selectorId">{{
          label
        }}</VLabel>
        <VExpansionPanelTitle
          v-if="collapsible"
          class="jsonforms-vuetify-mixed-disclosure"
          :aria-controls="`${controlId}-mixed-workspace`"
          :aria-label="collapseLabel"
        />
      </div>
      <VExpansionPanelText :id="`${controlId}-mixed-workspace`" eager>
        <slot />
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import {
  VExpansionPanel,
  VExpansionPanels,
  VExpansionPanelText,
  VExpansionPanelTitle,
  VLabel,
} from 'vuetify/components';

defineProps<{ collapsible: boolean; controlId: string; selectorId: string; label: string }>();
const expanded = defineModel<boolean>('expanded', { required: true });
const t = useTranslator();
const collapseLabel = computed(() =>
  expanded.value
    ? t.value('mixed.collapseEditor', 'Collapse editor')
    : t.value('mixed.expandEditor', 'Expand editor'),
);
</script>

<style scoped>
.jsonforms-vuetify-mixed-header {
  display: grid;
  grid-template-columns: minmax(0, 16rem) minmax(0, 1fr) auto;
  align-items: start;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
}

.jsonforms-vuetify-mixed-label {
  min-height: 2.5rem;
  white-space: normal;
}

.jsonforms-vuetify-mixed-disclosure {
  grid-column: -2;
  min-height: 2.5rem;
  width: auto;
  padding: 0.5rem;
}
</style>
