import { examples as publishedExamples } from '@chobantonov/jsonforms-extended-spec/examples';
import { describe, expect, it } from 'vitest';
import { findDemoExample, useExampleFilter } from '../src/app/useExampleFilter';
import { createDemoExamples } from '../src/examples';
import { bindPublishedTranslations } from '../src/examples/specLocalization';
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
  it('binds published Additional Errors translations without modifying the fixture', () => {
    const canonical = publishedExamples.find(({ id }) => id === 'additional-errors');
    const example = createDemoExamples('antdv', () => 'bg-BG').find(
      ({ name }) => name === 'spec-additional-errors',
    );
    const email = 'specAdditionalErrors.schema.properties.contact.properties.email';
    expect(example?.schema).toHaveProperty(
      ['properties', 'contact', 'properties', 'email', 'i18n'],
      email,
    );
    expect(example?.schema).toHaveProperty(
      ['properties', 'language', 'oneOf', '0', 'i18n'],
      'specAdditionalErrors.schema.properties.language.oneOf.0.label',
    );
    expect(example?.uischema).toHaveProperty(['elements', '0', 'i18n'], 'intro');
    expect(example?.uischema).toHaveProperty(
      ['elements', '1', 'elements', '0', 'elements', '1', 'elements', '0', 'i18n'],
      'specAdditionalErrors.ui.elements.1.elements.0.elements.1.elements.0',
    );
    expect(example?.i18n?.translate?.(`${email}.label`, 'Email')).toBe('Имейл');
    expect(example?.data).toBe(canonical?.data);
    expect(canonical?.schema).not.toHaveProperty([
      'properties',
      'contact',
      'properties',
      'email',
      'i18n',
    ]);
  });

  it('uses structural paths while preserving authored keys and payloads', () => {
    const schema = {
      type: 'object' as const,
      properties: {
        first: { title: 'Same title', type: 'string' as const, i18n: 'authored' },
        second: { title: 'Same title', type: 'string' as const, const: 'pinned' },
      },
      default: { second: 'pinned' },
    };
    const params = { label: 'Payload label' };
    const uischema = { type: 'Button', label: 'Go', params };
    const translated = bindPublishedTranslations(
      { schema, uischema },
      {
        bg: {
          'specExample.schema.properties.first.label': 'First',
          'specExample.schema.properties.second.label': 'Second',
          'specExample.schema.default.label': 'Default payload',
          'specExample.ui.label': 'Translated action',
          'specExample.ui.params.label': 'Translated payload',
        },
      },
    );
    expect(translated.schema).toHaveProperty(['properties', 'first', 'i18n'], 'authored');
    expect(translated.schema).toHaveProperty(
      ['properties', 'second', 'i18n'],
      'specExample.schema.properties.second',
    );
    expect(translated.schema).toHaveProperty('default', schema.default);
    expect(translated.uischema).toHaveProperty('i18n', 'specExample.ui');
    expect(translated.uischema).toHaveProperty('params', params);
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('discovers the published catalog for %s', (variant) => {
    const examples = createDemoExamples(variant, () => 'en');
    const expected = publishedExamples.map(({ id, title }) => [`spec-${id}`, `Spec: ${title}`]);
    expect(
      examples
        .filter(({ source }) => source === 'spec')
        .map(({ name, label }) => [name, label])
        .sort(),
    ).toEqual(expected.sort());
    const filter = useExampleFilter(() => examples);
    expect(filter.source.value).toBe('spec');
    expect(filter.matches.value.every(({ source }) => source === 'spec')).toBe(true);
    filter.source.value = 'all';
    expect(filter.matches.value.some(({ name }) => name === 'main')).toBe(true);
    const originals = examples.filter(({ source }) => source === 'jsonforms');
    expect(originals.length).toBeGreaterThan(0);
    expect(originals.every(({ name }) => name.startsWith('jsonforms-'))).toBe(true);
    const original = originals.find(({ name }) => name === 'jsonforms-control-options');
    expect(original).toBeDefined();
    expect(findDemoExample(examples, 'control-options')).toBe(original);
  });

  it.each(['antdv', 'shadcn', 'vuetify'])('exposes Additional Properties for %s', (variant) => {
    const example = createDemoExamples(variant, () => 'en').find(
      ({ name }) => name === 'spec-additional-properties',
    );
    expect(example?.label).toBe('Spec: Additional properties');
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
    expect(example?.label).toBe('Spec: Tuple control');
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
    expect(example?.label).toBe('Spec: Mixed control');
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
    expect(example?.label).toBe('Spec: File control');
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
