import { describe, expect, it } from 'vitest';
import { createDemoExamples } from '../src/examples';
describe('layout examples', () => {
  it.each(['antdv', 'primevue', 'shadcn', 'vuetify'])(
    'exposes Svelte-compatible examples for %s',
    (variant) => {
      const examples = createDemoExamples(variant, () => 'en');
      for (const [name, label] of [
        ['presentation-renderers', 'Presentation Renderers'],
        ['horizontal-sizing', 'Horizontal Layout Sizing'],
        ['collapsible-groups', 'Collapsible Groups'],
        ['split-layout', 'Split Layout'],
      ]) {
        expect(examples.find((example) => example.name === name)?.label).toBe(label);
      }
    },
  );
});
