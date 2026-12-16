<template>
  <Button
    v-if="toggle.visible"
    type="button"
    variant="ghost"
    size="icon"
    v-bind="toggle.attributes"
    @click="panel.toggle()"
  >
    <ChevronDownIcon v-if="toggle.expanded" aria-hidden="true" /><ChevronRightIcon
      v-else
      aria-hidden="true"
    />
  </Button>
</template>

<script setup lang="ts">
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { ChevronDownIcon, ChevronRightIcon } from '@lucide/vue';
import {
  useArrayPanelToggle,
  type ArrayPanelState,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ panel: ArrayPanelState; label?: string }>();
const toggle = useArrayPanelToggle(
  () => props.panel,
  () => props.label,
);
</script>
