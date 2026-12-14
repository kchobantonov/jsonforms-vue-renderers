import { Generate, type JsonSchema } from '@jsonforms/core';
import isEqual from 'lodash/isEqual';
import { ref, shallowRef, toRaw, watch } from 'vue';

const annotations = new Set([
  '$id',
  '$schema',
  '$comment',
  'description',
  'title',
  'default',
  'examples',
]);

export function isUnrestrictedSchema(schema: JsonSchema | boolean | undefined) {
  return (
    schema === true ||
    (!!schema &&
      typeof schema === 'object' &&
      Object.keys(schema).every((key) => annotations.has(key)))
  );
}

/** Refresh inference on external data replacement while preserving the editor's current schema. */
export function useInferredJsonSchema(
  authoredSchema: () => JsonSchema | null | undefined,
  externalData: () => unknown,
) {
  const formData = ref(externalData());
  const inferred = shallowRef<JsonSchema>();
  const noEcho = Symbol('no matching form data echo');
  let outgoing: unknown = noEcho;

  watch(
    [authoredSchema, externalData],
    ([schema, data], [before, previousData]) => {
      const echo = outgoing !== noEcho && isEqual(toRaw(data), outgoing);
      if (!echo && !Object.is(data, previousData)) {
        outgoing = noEcho;
        formData.value = data;
      }
      if (schema != null) {
        inferred.value = undefined;
        return;
      }
      if (before == null && echo) return;
      const current = toRaw(formData.value);
      const next = current === undefined ? undefined : Generate.jsonSchema(current);
      if (!isEqual(inferred.value, next)) inferred.value = next;
    },
    { immediate: true },
  );

  return {
    inferred,
    formData,
    recordFormData(data: unknown) {
      outgoing = toRaw(data);
      formData.value = data;
    },
  };
}
