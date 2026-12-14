<template>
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
import { computed } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';

const props = defineProps<{
  examples: ReadonlyArray<{ name: string; label: string }>;
  activeExample: string;
}>();
const emit = defineEmits<{ select: [name: string] }>();
const search = defineModel<string>({ required: true });
const matches = computed(() => {
  const term = search.value.trim().toLowerCase();
  return props.examples.filter((example) => example.label.toLowerCase().includes(term));
});
</script>
