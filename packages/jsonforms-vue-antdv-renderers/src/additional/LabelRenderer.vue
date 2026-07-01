<template>
  <TypographyText
    v-if="input.label.value.visible"
    :class="input.styles.label.root"
    v-bind="input.antdvProps('TypographyText')"
  >
    {{ input.label.value.text }}
  </TypographyText>
</template>

<script setup lang="ts">
import { type LabelElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsLabel, type RendererProps } from '@jsonforms/vue';
import { Typography } from 'ant-design-vue';
import { useAntdvLabel } from '../util';

const props = defineProps(rendererProps<LabelElement>());
const TypographyText = Typography.Text;
const input = useAntdvLabel(useJsonFormsLabel(props as RendererProps<LabelElement>));
</script>
