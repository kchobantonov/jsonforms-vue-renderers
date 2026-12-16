<template>
  <ImageView v-bind="$props">
    <template #unavailable="{ message }">
      <Alert><AlertDescription>{{ message }}</AlertDescription></Alert>
    </template>
  </ImageView>
</template>

<script setup lang="ts">
import { ImageViewRenderer as ImageView } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Alert, AlertDescription } from '@jsonforms-vue-shadcn-ui/alert';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';

defineProps(rendererProps<Layout>());
</script>
