<template>
  <AccordionHeader class="jsonforms-shadcn-accordion-header">
    <AccordionTriggerPrimitive
      v-bind="{ ...forwarded, ...$attrs }"
      data-slot="accordion-trigger"
      class="jsonforms-shadcn-accordion-trigger"
    >
      <slot />
      <svg
        data-slot="accordion-trigger-icon"
        class="jsonforms-shadcn-accordion-trigger-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </AccordionTriggerPrimitive>
  </AccordionHeader>
</template>

<script setup lang="ts">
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
