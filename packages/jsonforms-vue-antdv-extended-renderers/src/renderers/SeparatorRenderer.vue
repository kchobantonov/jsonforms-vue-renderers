<template>
  <Separator v-bind="$props" v-slot="{ orientation }">
    <Divider class="jsonforms-separator" :type="orientation" :aria-orientation="orientation" />
  </Separator>
</template>

<script setup lang="ts">
import { SeparatorRenderer as Separator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { Divider } from 'ant-design-vue';

defineProps(rendererProps<Layout>());
</script>
