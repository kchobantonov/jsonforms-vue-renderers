import { describe, expect, it } from 'vitest';
import { createDemoExamples } from '../src/examples';
describe('layout examples', () => {
  it.each(['antdv', 'shadcn', 'vuetify'])(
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

describe('spec examples', () => {
  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Additional Properties for %s', (variant) => {
    const example = createDemoExamples(variant, () => 'en').find(
      ({ name }) => name === 'spec-additional-properties',
    );
    expect(example?.label).toBe('Spec · Additional Properties');
    expect(example?.config?.allowEmptyPropertyNames).toBe(true);
    expect(example?.data).toMatchObject({ labels: { '': 'unnamed label', 'items[0]': 'crate' } });
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Property Pagination for %s', (variant) => {
    const example = createDemoExamples(variant, () => 'bg').find(
      ({ name }) => name === 'spec-property-pagination',
    );
    expect(example?.data).toMatchObject({ bookingReference: 'CONF-2026-104' });
    expect(example?.i18n?.translate?.('collection.page', '', { current: 1, pages: 3 })).toBe(
      'Страница 1 от 3',
    );
    expect(example?.i18n?.translate?.('collection.page', '', { current: 2, pages: 3 })).toBe(
      'Страница 2 от 3',
    );
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Tuple Control for %s', (variant) => {
    let locale = 'en';
    const example = createDemoExamples(variant, () => locale).find(
      ({ name }) => name === 'spec-tuple-control',
    );
    expect(example?.label).toBe('Spec · Tuple Control');
    expect(example?.data).toHaveProperty('coordinates');
    expect(example?.uischemas).toHaveLength(5);
    expect(JSON.stringify(example?.uischema)).toContain('"variant":"tuple"');
    const context = { error: { params: { limit: 0 } } };
    expect(example?.i18n?.translate?.('error.minimum', undefined, context)).toBe(
      'Enter 0 or more.',
    );
    locale = 'bg';
    expect(example?.i18n?.translate?.('error.minimum', undefined, context)).toBe(
      'Въведете 0 или повече.',
    );
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes the draft 2020-12 tuple for %s', (variant) => {
    const example = createDemoExamples(variant, () => 'en').find(
      ({ name }) => name === 'tuple-draft-2020',
    );
    expect(example?.schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(example?.data).toMatchObject({ coordinates: [1, 2, 3] });
    expect(example?.i18n?.translate?.('tuple2020.x.label', '')).toBeTruthy();
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Mixed Control for %s', (variant) => {
    const example = createDemoExamples(variant, () => 'en').find(
      ({ name }) => name === 'spec-mixed-control',
    );
    expect(example?.label).toBe('Spec · Mixed Control');
    expect(example?.config?.jsonformsExtended.mixed.collapsed).toBe(true);
    expect(JSON.stringify(example?.uischema)).toContain('"structuredLayout":"code"');
    expect(example?.i18n?.translate?.('mixed.treeLabel', '')).toBe('Value structure');
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Temporal Controls for %s', (variant) => {
    let locale = 'en';
    const example = createDemoExamples(variant, () => locale).find(
      ({ name }) => name === 'spec-temporal-controls',
    );
    const label = 'specTemporalControls.schema.properties.schemaBased.properties.duration.label';
    expect(example?.data).toMatchObject({ schemaBased: { duration: 'PT1H30M', weeks: 'P2W' } });
    expect(example?.i18n?.translate?.(label, '')).toBe('Session length');
    locale = 'bg';
    expect(example?.i18n?.translate?.(label, '')).toBe('Продължителност на срещата');
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes File Control for %s', (variant) => {
    const example = createDemoExamples(variant, () => 'en').find(
      ({ name }) => name === 'spec-file-control',
    );
    expect(example?.label).toBe('Spec · File Control');
    expect(example?.uischema.type).toBe('VerticalLayout');
    expect(example?.i18n?.translate?.('featureNavigation.section1.label', '')).toBe(
      'Multiple files',
    );
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Numeric Controls for %s', (variant) => {
    let locale = 'en';
    const example = createDemoExamples(variant, () => locale).find(
      ({ name }) => name === 'spec-numeric-controls',
    );

    expect(example?.data).toMatchObject({ quantity: 0, batchCount: 3, toleranceMm: -2.5 });
    expect(example?.i18n?.translate?.('featureNavigation.section1.label', '')).toBe('Integers');
    locale = 'bg';
    expect(example?.i18n?.locale).toBe('bg');
    expect(example?.i18n?.translate?.('error.type', '')).toBe('Въведете цяло число.');
  });
});
