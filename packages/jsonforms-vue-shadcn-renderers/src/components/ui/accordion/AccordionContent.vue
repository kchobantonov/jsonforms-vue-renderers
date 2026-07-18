<template>
  <AccordionContentPrimitive
    v-bind="forwarded"
    data-slot="accordion-content"
    class="jsonforms-shadcn-accordion-content"
  >
    <div class="jsonforms-shadcn-accordion-content-inner">
      <slot />
    </div>
  </AccordionContentPrimitive>
</template>

<script setup lang="ts">
import {
  AccordionContent as AccordionContentPrimitive,
  type AccordionContentProps,
  useForwardProps,
} from 'reka-ui';

const props = defineProps<AccordionContentProps>();
const forwarded = useForwardProps(props);
</script>
