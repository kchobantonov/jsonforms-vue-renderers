<template>
  <SectionDataIndicator v-if="hasData" />
  <ObjectValidationMark v-if="layout.label" :message="objectMessage" />
  <ContainerValidationIndicator
    v-if="showValidation"
    :element="layout.uischema"
    :path="layout.path"
  />
</template>

<script setup lang="ts">
import type { LayoutProps } from '@jsonforms/core';
import ContainerValidationIndicator from './ContainerValidationIndicator.vue';
import SectionDataIndicator from './SectionDataIndicator.vue';
import ObjectValidationMark from './ObjectValidationMark.vue';
import { useObjectDetailMessage } from '../util/objectValidation';

const props = withDefaults(
  defineProps<{
    layout: Pick<LayoutProps, 'uischema' | 'path' | 'label'>;
    hasData: boolean;
    showValidation?: boolean;
  }>(),
  { showValidation: true },
);
const objectMessage = useObjectDetailMessage(() => props.layout);
</script>
