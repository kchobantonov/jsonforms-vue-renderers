<template>
  <ImageView v-bind="$props">
    <template #unavailable="{ message }">
      <VAlert type="warning" variant="tonal" :text="message" />
    </template>
  </ImageView>
</template>

<script setup lang="ts">
import { ImageViewRenderer as ImageView } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { VAlert } from 'vuetify/components';

defineProps(rendererProps<Layout>());
</script>
