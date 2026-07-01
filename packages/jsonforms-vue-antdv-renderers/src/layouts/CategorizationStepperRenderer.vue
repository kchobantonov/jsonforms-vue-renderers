<template>
  <div v-if="input.layout.value.visible" :class="input.styles.categorization.root">
    <Steps
      :current="current"
      :items="categories.map((element) => ({ title: element.label }))"
      v-bind="input.antdvProps('Steps')"
      @change="current = $event"
    />
    <div class="jsonforms-antdv-categorization-step">
      <DispatchRenderer
        v-if="categories[current]"
        v-bind="dispatchProps(input.layout, categories[current], current)"
      />
    </div>
    <div class="jsonforms-antdv-categorization-actions">
      <Button :disabled="current === 0" @click="current = Math.max(0, current - 1)">
        Previous
      </Button>
      <Button
        type="primary"
        :disabled="current >= categories.length - 1"
        @click="current = Math.min(categories.length - 1, current + 1)"
      >
        Next
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { type Categorization } from '@jsonforms/core';
import { DispatchRenderer, rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { Button, Steps } from 'ant-design-vue';
import { computed, ref } from 'vue';
import { useAntdvLayout } from '../util';
import { dispatchProps } from './common';

const props = defineProps(rendererProps<Categorization>());
const input = useAntdvLayout(useJsonFormsLayout(props as RendererProps<Categorization>));
const current = ref(0);
const categories = computed(() => (input.layout.value.uischema as Categorization).elements ?? []);
</script>
