<script setup lang="ts">
import type { DemoValidationSummary } from '../app/validation';

defineProps<{ validation: DemoValidationSummary }>();
</script>

<template>
  <div class="demo-validation-tooltip">
    <template v-for="group in validation.groups" :key="group.title">
      <strong>{{ group.title }}</strong>
      <span v-for="(message, index) in group.messages" :key="index">{{ message }}</span>
    </template>
    <strong v-if="validation.statusText">{{ validation.statusText }}</strong>
  </div>
</template>
