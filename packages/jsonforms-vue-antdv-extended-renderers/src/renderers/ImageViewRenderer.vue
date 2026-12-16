<template>
  <ImageView v-bind="$props">
    <template #unavailable="{ message }">
      <Alert type="warning" :message="message" />
    </template>
  </ImageView>
</template>

<script setup lang="ts">
import { ImageViewRenderer as ImageView } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { Alert } from 'ant-design-vue';

defineProps(rendererProps<Layout>());
</script>
