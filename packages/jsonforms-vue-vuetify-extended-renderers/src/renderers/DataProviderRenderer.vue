<template>
  <SharedDataProviderRenderer v-bind="props" :legacy-provider-key="DataProviderKey" />
</template>

<script setup lang="ts">
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { SharedDataProviderRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
import { DataProviderKey } from '../core';

const props = defineProps(rendererProps<Layout>());
</script>
