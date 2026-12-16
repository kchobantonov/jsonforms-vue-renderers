<template>
  <component :is="tooltip" v-if="message" v-slot="slot" :label="message">
    <span
      v-bind="slot?.activator"
      class="jsonforms-container-validation-indicator"
      data-property-name-error
      role="img"
      tabindex="0"
      :aria-label="label"
      >!</span
    >
  </component>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, type Component } from 'vue';

const props = defineProps<{ name: string; message?: string; tooltip: Component }>();
const t = useTranslator();
const label = computed(() => {
  const name = JSON.stringify(props.name);
  const message = props.message ?? '';
  return t.value('additionalProperties.nameError', `${name}: ${message}`, { name, message });
});
</script>

<style src="./containerValidation.css"></style>
