<template>
  <span
    class="jsonforms-section-data-indicator"
    role="img"
    :aria-label="label"
    :title="label"
    data-group-indicator
    >●</span
  >
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';

const t = useTranslator();
const label = computed(() => t.value('group.dataIndicator', 'Section contains data'));
</script>
