<template>
  <div
    v-if="input.label.value.visible"
    :class="input.styles.label.root"
    v-bind="input.rekaProps('Label')"
  >
    {{ input.label.value.text }}
  </div>
</template>

<script setup lang="ts">
import { type LabelElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsLabel, type RendererProps } from '@jsonforms/vue';
import { useRekaLabel } from '../util';

const props = defineProps(rendererProps<LabelElement>());
const input = useRekaLabel(useJsonFormsLabel(props as RendererProps<LabelElement>));
</script>
