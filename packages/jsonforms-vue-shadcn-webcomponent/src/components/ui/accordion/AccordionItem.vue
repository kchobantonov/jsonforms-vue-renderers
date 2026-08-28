<template>
  <AccordionItemPrimitive
    v-bind="forwarded"
    data-slot="accordion-item"
    class="jsonforms-shadcn-accordion-item"
  >
    <slot />
  </AccordionItemPrimitive>
</template>

<script setup lang="ts">
import {
  AccordionItem as AccordionItemPrimitive,
  type AccordionItemProps,
  useForwardProps,
} from 'reka-ui';

const props = defineProps<AccordionItemProps>();
const forwarded = useForwardProps(props);
</script>
