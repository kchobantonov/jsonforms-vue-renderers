<template>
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
import { Button, Input } from 'ant-design-vue';
import { computed } from 'vue';

const InputSearch = Input.Search;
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

<style scoped>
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
}
</style>
