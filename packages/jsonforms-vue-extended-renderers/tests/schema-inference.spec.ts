import { expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import type { JsonSchema } from '@jsonforms/core';
import { createAjv } from '../src/core/validate';
import {
  generateRootUISchema,
  useInferredJsonSchema,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps root object editing for referenced dynamic properties and unrestricted schemas', () => {
  const ref = (target: JsonSchema): JsonSchema => ({
    $ref: '#/definitions/root',
    definitions: { root: target },
  });
  const object: JsonSchema = { type: 'object', properties: { title: { type: 'string' } } };
  const control = { type: 'Control', scope: '#' };
  expect(
    generateRootUISchema(ref({ ...object, additionalProperties: { type: 'string' } })),
  ).toEqual(control);
  expect(generateRootUISchema(ref(object), true)).toEqual(control);
  expect(generateRootUISchema(ref({}))).toEqual(control);
  expect(generateRootUISchema(ref(object))).toMatchObject({
    elements: [{ type: 'Control', scope: '#/properties/title' }],
  });
});

it('keeps inferred required fields and live data through repeated serialized host echoes', async () => {
  const sample = ref<unknown>({ title: 'Title', rows: [{ count: 1 }] });
  const scope = effectScope();
  try {
    const form = scope.run(() =>
      useInferredJsonSchema(
        () => undefined,
        () => sample.value,
      ),
    )!;
    const schema = form.inferred.value;
    const edit = { rows: [{ count: 1 }] };
    form.recordFormData(edit);
    const live = form.formData.value;
    for (let count = 0; count < 2; count++) {
      sample.value = JSON.parse(JSON.stringify(edit));
      await nextTick();
      expect(form.inferred.value).toBe(schema);
      expect(form.formData.value).toBe(live);
    }
    const validate = createAjv().compile(schema!);
    expect(validate(form.formData.value)).toBe(false);
    expect(validate.errors).toEqual([
      expect.objectContaining({ params: { missingProperty: 'title' } }),
    ]);

    sample.value = { description: 'Replacement' };
    await nextTick();
    expect(form.formData.value).toBe(sample.value);
    expect(form.inferred.value?.required).toEqual(['description']);
  } finally {
    scope.stop();
  }
});

it('infers from the latest local edits when an authored schema is cleared', async () => {
  const authored = ref<JsonSchema>();
  const sample = { title: 'Original' };
  const scope = effectScope();
  try {
    const form = scope.run(() =>
      useInferredJsonSchema(
        () => authored.value,
        () => sample,
      ),
    )!;
    expect(form.inferred.value?.required).toEqual(['title']);
    authored.value = {};
    await nextTick();
    expect(form.inferred.value).toBeUndefined();

    form.recordFormData({ description: 'Local edit' });
    authored.value = undefined;
    await nextTick();
    expect(form.inferred.value?.required).toEqual(['description']);
    expect(form.formData.value).toEqual({ description: 'Local edit' });
  } finally {
    scope.stop();
  }
});

it('accepts equal replacements and permutations in an authored form', async () => {
  const schema: JsonSchema = { type: 'array', items: { type: 'object' } };
  const first = { name: 'Equal content' };
  const second = { ...first };
  const sample = ref([first, second]);
  const scope = effectScope();
  try {
    const form = scope.run(() =>
      useInferredJsonSchema(
        () => schema,
        () => sample.value,
      ),
    )!;
    form.recordFormData(sample.value);
    sample.value = [second, first];
    await nextTick();
    expect(form.formData.value).toBe(sample.value);
    form.recordFormData(sample.value);
    sample.value = [second, { ...first }];
    await nextTick();
    expect(form.formData.value).toBe(sample.value);
  } finally {
    scope.stop();
  }
});

it('permits overlapping generated item shapes while retaining disjoint and authored branches', async () => {
  const authored = ref<JsonSchema>();
  const sample = ref<unknown>([1, 'two']);
  const scope = effectScope();
  try {
    const form = scope.run(() =>
      useInferredJsonSchema(
        () => authored.value,
        () => sample.value,
      ),
    )!;
    expect(form.inferred.value?.items).toEqual({
      oneOf: [{ type: 'integer' }, { type: 'string' }],
    });
    sample.value = [1, 1.5];
    await nextTick();
    const generated = form.inferred.value!;
    expect(generated.items).toEqual({ anyOf: [{ type: 'integer' }, { type: 'number' }] });
    const ajv = createAjv();
    const validate = ajv.compile(generated);
    expect(validate(sample.value)).toBe(true);
    expect(validate([false, 1.5])).toBe(false);
    authored.value = { type: 'array', items: { oneOf: [{ type: 'integer' }, { type: 'number' }] } };
    await nextTick();
    expect(form.inferred.value).toBeUndefined();
    expect(ajv.validate(authored.value, sample.value)).toBe(false);
  } finally {
    scope.stop();
  }
});

it('infers exact value schemas and required keys for literal names', () => {
  const sample = {
    pairs: [
      { 'a.b': 'literal', a: { b: 'nested' }, '': 1, 'edge.\n': true },
      { ['__proto__']: 'ordinary data' },
    ],
  };
  const scope = effectScope();
  try {
    const form = scope.run(() =>
      useInferredJsonSchema(
        () => undefined,
        () => sample,
      ),
    )!;
    const alternatives = form.inferred.value?.properties?.pairs.items as JsonSchema;
    const [dotted, prototype] = alternatives.anyOf!;
    expect(Object.keys(dotted.properties ?? {})).toEqual(['a']);
    expect(dotted.required).toEqual(['a.b', 'a', '', 'edge.\n']);
    expect(prototype.required).toEqual(['__proto__']);
    const validator = createAjv(undefined, { ownProperties: true });
    expect(validator.validate(form.inferred.value!, sample)).toBe(true);
    expect(validator.validate(dotted, { ...sample.pairs[0], 'a.b': 10 })).toBe(false);
    expect(validator.validate(dotted, { ...sample.pairs[0], 'edge.\n\n': 'different key' })).toBe(
      true,
    );
    expect(validator.validate(prototype, { ['__proto__']: 10 })).toBe(false);
    expect(validator.validate(prototype, {})).toBe(false);
  } finally {
    scope.stop();
  }
});
