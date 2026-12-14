<template>
  <Accordion
    type="single"
    :collapsible="collapsible"
    :model-value="expanded ? 'value' : undefined"
    @update:model-value="expanded = $event === 'value'"
  >
    <AccordionItem
      value="value"
      class="jsonforms-shadcn-mixed-panel"
      :class="{ 'jsonforms-shadcn-mixed-tree-panel': tree }"
    >
      <div class="jsonforms-shadcn-mixed-summary jsonforms-shadcn-mixed-tree-summary">
        <slot name="selector" />
        <AccordionTrigger
          v-if="collapsible"
          class="jsonforms-shadcn-mixed-tree-panel-trigger"
          :aria-label="disclosureLabel"
        />
      </div>
      <AccordionContent>
        <slot />
      </AccordionContent>
    </AccordionItem>
  </Accordion>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@jsonforms-vue-shadcn-ui/accordion';
import { computed } from 'vue';

defineProps<{ collapsible: boolean; tree: boolean }>();
const expanded = defineModel<boolean>({ required: true });
const t = useTranslator();
const disclosureLabel = computed(() =>
  expanded.value
    ? t.value('mixed.collapseEditor', 'Collapse editor')
    : t.value('mixed.expandEditor', 'Expand editor'),
);
</script>
