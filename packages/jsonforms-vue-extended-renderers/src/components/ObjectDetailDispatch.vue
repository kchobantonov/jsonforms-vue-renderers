<template>
  <component :is="frame ?? 'div'" :data-object-boundary="frame ? '' : undefined">
    <template v-if="title" #title>
      <span>{{ title }}</span> <ObjectValidationMark :message="message" />
    </template>
    <p
      v-if="message && !title && uischema.type !== 'Group'"
      class="jsonforms-container-own-errors"
      data-object-validation
    >
      {{ message }}
    </p>
    <DispatchRenderer v-if="showFields" v-bind="props" />
    <component :is="additional" v-if="uischema.type !== 'Group'" />
  </component>
</template>

<script setup lang="ts">
import { isLayout } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import ObjectValidationMark from './ObjectValidationMark.vue';
import { provideObjectDetail } from '../util/objectValidation';

const props = defineProps(rendererProps());
const { message, frame, title, additional } = provideObjectDetail(() => props);
const showFields = computed(
  () =>
    props.uischema.type !== 'VerticalLayout' ||
    !isLayout(props.uischema) ||
    props.uischema.elements.length > 0,
);
</script>

<style src="./containerValidation.css"></style>
