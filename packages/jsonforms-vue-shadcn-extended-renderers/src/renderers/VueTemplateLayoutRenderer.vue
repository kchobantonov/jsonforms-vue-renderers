<template>
  <SharedVueTemplateLayout :layout="layout" />
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import {
  SharedVueTemplateLayout,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props);
</script>
