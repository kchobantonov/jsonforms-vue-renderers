<template>
  <Separator v-bind="$props" v-slot="{ orientation }">
    <VDivider class="jsonforms-separator" :vertical="orientation === 'vertical'" />
  </Separator>
</template>

<script setup lang="ts">
import { SeparatorRenderer as Separator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { VDivider } from 'vuetify/components';

defineProps(rendererProps<Layout>());
</script>
