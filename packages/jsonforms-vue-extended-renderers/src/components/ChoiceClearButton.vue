<template>
  <component
    :is="button ?? 'button'"
    v-bind="buttonProps ?? { type: 'button' }"
    :aria-label="t('control.clearValue', 'Clear value')"
    :disabled="disabled"
    @mousedown.prevent
    @click="emit('clear')"
  >
    <span aria-hidden="true">×</span>
  </component>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';

import type { Component } from 'vue';
defineProps<{ disabled?: boolean; button?: Component; buttonProps?: Record<string, unknown> }>();
const emit = defineEmits<{ clear: [] }>();
const t = useTranslator();
</script>
