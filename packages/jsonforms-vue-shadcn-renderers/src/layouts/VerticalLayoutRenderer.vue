<template>
  <PortableLayout
    :layout-component="FieldGroup"
    :item-component="Field"
    :class="input.styles.verticalLayout.root"
    :item-class="input.styles.verticalLayout.item"
    v-bind="{ ...$props, ...input.shadcnProps('VerticalLayout') }"
  />
</template>

<script setup lang="ts">
import { FieldGroup, Field } from '@jsonforms-vue-shadcn-ui/field';
import { PortableLayout } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { useShadcnLayout } from '../util';

const props = defineProps(rendererProps<Layout>());
const input = useShadcnLayout(useJsonFormsLayout(props));
</script>
