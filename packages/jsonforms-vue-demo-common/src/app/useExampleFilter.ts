import { computed, ref } from 'vue';

export const exampleSourceOptions = [
  { value: 'all', label: 'All examples' },
  { value: 'spec', label: 'Spec examples' },
  { value: 'jsonforms', label: 'JSON Forms originals' },
] as const;

export type ExampleSourceFilter = (typeof exampleSourceOptions)[number]['value'];

export type ExampleLink = {
  name: string;
  label: string;
  source?: 'jsonforms';
};

export function useExampleFilter<T extends ExampleLink>(examples: () => readonly T[]) {
  const search = ref('');
  const source = ref<ExampleSourceFilter>('all');
  const matches = computed(() => {
    const term = search.value.trim().toLowerCase();
    return examples().filter(
      (example) =>
        matchesSource(example, source.value) && example.label.toLowerCase().includes(term),
    );
  });
  return { search, source, matches };
}

function matchesSource(example: ExampleLink, source: ExampleSourceFilter) {
  if (source === 'spec') return example.name.startsWith('spec-');
  if (source === 'jsonforms') return example.source === 'jsonforms';
  return true;
}

export function mergeDemoExamples<T extends ExampleLink>(
  base: readonly T[],
  overrides: readonly T[],
) {
  const byName = new Map(base.map((example) => [example.name, example]));
  for (const example of overrides) {
    const original = byName.get(example.name);
    if (original?.source === 'jsonforms') {
      const name = `jsonforms-${original.name}`;
      byName.set(name, { ...original, name, label: `JSON Forms: ${original.label}` });
    }
    byName.set(example.name, example);
  }
  return Array.from(byName.values()).sort((a, b) => a.label.localeCompare(b.label));
}
