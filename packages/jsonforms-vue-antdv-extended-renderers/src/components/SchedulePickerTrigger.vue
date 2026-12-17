<template>
  <Button html-type="button" type="text" size="small" :disabled="disabled" :aria-label="label">
    <ClockCircleOutlined aria-hidden="true" />
  </Button>
</template>

<script setup lang="ts">
import { ClockCircleOutlined } from '@ant-design/icons-vue';
import { Button } from 'ant-design-vue';

defineProps<{ label: string; disabled: boolean }>();
</script>
