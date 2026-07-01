<template>
  <div v-if="input.layout.value.visible" :class="input.styles.categorization.root">
    <div class="jsonforms-shadcn-stepper-list">
      <button
        v-for="(element, index) in categories"
        :key="'step-' + index"
        type="button"
        class="jsonforms-shadcn-step-trigger"
        :aria-current="current === index ? 'step' : undefined"
        @click="current = index"
      >
        {{ element.label }}
      </button>
    </div>
    <DispatchRenderer
      v-if="categories[current]"
      v-bind="dispatchProps(input.layout, categories[current], current)"
    />
    <div class="jsonforms-shadcn-categorization-actions">
      <button
        type="button"
        class="jsonforms-shadcn-button"
        :disabled="current === 0"
        @click="current = Math.max(0, current - 1)"
      >
        Previous
      </button>
      <button
        type="button"
        class="jsonforms-shadcn-button jsonforms-shadcn-button-primary"
        :disabled="current >= categories.length - 1"
        @click="current = Math.min(categories.length - 1, current + 1)"
      >
        Next
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed, ref } from 'vue';
import { useShadcnLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useShadcnLayout(useJsonFormsLayout(props as RendererProps<Categorization>));
const current = ref(0);
const categories = computed(() => (input.layout.value.uischema as Categorization).elements ?? []);
</script>
