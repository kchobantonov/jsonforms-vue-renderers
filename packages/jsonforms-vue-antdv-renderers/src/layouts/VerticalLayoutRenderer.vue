<template>
  <PortableLayout
    :layout-component="Row"
    :item-component="Col"
    :class="input.styles.verticalLayout.root"
    :item-class="input.styles.verticalLayout.item"
    v-bind="{ ...$props, ...input.antdvProps('VerticalLayout') }"
  />
</template>

<script setup lang="ts">
import { Row, Col } from 'ant-design-vue';
import { PortableLayout } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { useAntdvLayout } from '../util';

const props = defineProps(rendererProps<Layout>());
const input = useAntdvLayout(useJsonFormsLayout(props));
</script>
