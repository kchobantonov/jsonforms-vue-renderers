<template>
  <AccordionHeader class="jsonforms-shadcn-accordion-header">
    <AccordionTriggerPrimitive
      v-bind="{ ...forwarded, ...$attrs }"
      data-slot="accordion-trigger"
      class="jsonforms-shadcn-accordion-trigger"
    >
      <slot />
      <ChevronDownIcon
        data-slot="accordion-trigger-icon"
        class="jsonforms-shadcn-accordion-trigger-icon"
        aria-hidden="true"
      />
    </AccordionTriggerPrimitive>
  </AccordionHeader>
</template>

<script setup lang="ts">
import { ChevronDownIcon } from '@lucide/vue';
import {
  AccordionHeader,
  AccordionTrigger as AccordionTriggerPrimitive,
  type AccordionTriggerProps,
  useForwardProps,
} from 'reka-ui';

defineOptions({ inheritAttrs: false });
const props = defineProps<AccordionTriggerProps>();
const forwarded = useForwardProps(props);
</script>
