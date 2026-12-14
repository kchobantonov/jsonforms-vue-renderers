<template>
  <component
    :is="button"
    v-bind="buttonProps"
    class="jsonforms-group-disclosure"
    :aria-label="label"
    :aria-controls="controls"
    :aria-expanded="expanded"
    @click="toggle"
  >
    <component :is="icon" aria-hidden="true" />
  </component>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue';

const props = defineProps<{
  button: Component;
  buttonProps: Record<string, unknown>;
  expandedIcon: Component;
  collapsedIcon: Component;
  label: string;
  controls: string;
  expanded: boolean;
  toggle: () => void;
}>();
const icon = computed(() => (props.expanded ? props.expandedIcon : props.collapsedIcon));
</script>
