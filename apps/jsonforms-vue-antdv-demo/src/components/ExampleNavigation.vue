<template>
  <div class="example-source">
    <label :for="sourceId">Example source</label>
    <Select :id="sourceId" v-model:value="source" :options="sourceOptions" />
  </div>
  <InputSearch
    v-model:value="search"
    aria-label="Search examples"
    placeholder="Search examples"
    allow-clear
  />
  <nav v-if="matches.length" aria-label="Examples" class="example-links">
    <Button
      v-for="example in matches"
      :key="example.name"
      :type="example.name === activeExample ? 'primary' : 'text'"
      :aria-current="example.name === activeExample ? 'page' : undefined"
      @click="emit('select', example.name)"
    >
      {{ example.label }}
    </Button>
  </nav>
  <p v-else role="status">No examples match your search.</p>
</template>

<script setup lang="ts">
import { Button, Input, Select } from 'ant-design-vue';
import { useId } from 'vue';
import {
  exampleSourceOptions,
  type ExampleLink,
  type ExampleSourceFilter,
} from '@chobantonov/jsonforms-vue-demo-common';

const InputSearch = Input.Search;
defineProps<{ matches: readonly ExampleLink[]; activeExample: string }>();
const emit = defineEmits<{ select: [name: string] }>();
const search = defineModel<string>({ required: true });
const source = defineModel<ExampleSourceFilter>('source', { required: true });
const sourceId = useId();
const sourceOptions = [...exampleSourceOptions];
</script>

<style scoped>
.example-source {
  display: grid;
  gap: 0.35rem;
  margin-block-end: 0.5rem;
}

.example-links {
  display: grid;
  gap: 0.25rem;
  margin-block-start: 1rem;
}

.example-links .ant-btn {
  height: auto;
  padding-block: 0.55rem;
  text-align: start;
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
