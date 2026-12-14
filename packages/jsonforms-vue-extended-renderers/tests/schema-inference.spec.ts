import { expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import type { JsonSchema } from '@jsonforms/core';
import { createAjv } from '../src/core/validate';
import { useInferredJsonSchema } from '@chobantonov/jsonforms-vue-renderer-common';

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
