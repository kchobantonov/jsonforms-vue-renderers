import { computed, ref } from 'vue';

export const exampleSourceOptions = [
  { value: 'all', label: 'All examples' },
  { value: 'spec', label: 'Spec examples' },
  { value: 'jsonforms', label: 'JSON Forms originals' },
] as const;

export type ExampleSourceFilter = (typeof exampleSourceOptions)[number]['value'];
export const originalExamplePrefix = 'jsonforms-';

export type ExampleLink = {
  name: string;
  label: string;
  source?: 'jsonforms' | 'spec';
};

export function useExampleFilter<T extends ExampleLink>(examples: () => readonly T[]) {
  const search = ref('');
  const source = ref<ExampleSourceFilter>(
    examples().some((example) => example.source === 'spec') ? 'spec' : 'all',
  );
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
  return source === 'all' || example.source === source;
}

export function mergeDemoExamples<T extends ExampleLink>(
  base: readonly T[],
  overrides: readonly T[],
) {
  const byName = new Map(base.map((example) => [example.name, example]));
  for (const example of overrides) byName.set(example.name, example);
  return Array.from(byName.values()).sort((a, b) => a.label.localeCompare(b.label));
}

export function findDemoExample<T extends ExampleLink>(examples: readonly T[], name: string) {
  return (
    examples.find((example) => example.name === name) ??
    examples.find(
      (example) => example.source === 'jsonforms' && example.name === originalExamplePrefix + name,
    )
  );
}
