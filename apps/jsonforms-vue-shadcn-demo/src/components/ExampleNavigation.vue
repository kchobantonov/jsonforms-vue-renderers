<template>
  <DemoSettingsSelect
    v-model="source"
    class="example-source"
    label="Example source"
    :options="exampleSourceOptions"
  />
  <Input
    v-model="search"
    aria-label="Search examples"
    placeholder="Search examples"
    type="search"
  />
  <nav v-if="matches.length" aria-label="Examples" class="example-links">
    <Button
      v-for="example in matches"
      :key="example.name"
      :variant="example.name === activeExample ? 'default' : 'outline'"
      :aria-current="example.name === activeExample ? 'page' : undefined"
      type="button"
      @click="emit('select', example.name)"
      >{{ example.label }}</Button
    >
  </nav>
  <p v-else role="status">No examples match your search.</p>
</template>

<script setup lang="ts">
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import {
  exampleSourceOptions,
  type ExampleLink,
  type ExampleSourceFilter,
} from '@chobantonov/jsonforms-vue-demo-common';
import DemoSettingsSelect from './DemoSettingsSelect.vue';

defineProps<{ matches: readonly ExampleLink[]; activeExample: string }>();
const emit = defineEmits<{ select: [name: string] }>();
const search = defineModel<string>({ required: true });
const source = defineModel<ExampleSourceFilter>('source', { required: true });
</script>

<style scoped>
.example-source {
  gap: 0.35rem;
  padding-block: 0 0.5rem;
  border: 0;
}
</style>
