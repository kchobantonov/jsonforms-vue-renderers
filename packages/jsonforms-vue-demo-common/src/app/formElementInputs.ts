import { toRaw, watch, type VNode } from 'vue';

export function watchDemoElementData(read: () => unknown, update: (value: unknown) => void) {
  // Vue gives a deep watch the same object for both values after an in-place edit.
  // Compare JSON snapshots so equivalent host echoes can still be skipped.
  return watch(
    () => JSON.stringify(read()),
    () => update(read()),
  );
}

export function encodeDemoElementData(data: unknown) {
  return typeof data === 'string' ? JSON.stringify(data) : data;
}

export function useDemoFormElementInputs(data: () => unknown) {
  let element: VNode['el'] = null;
  function assignData(value: unknown) {
    if (!element) return;
    const raw = toRaw(encodeDemoElementData(value));
    element.data = Array.isArray(raw) ? [...raw] : copyObjectInput(raw);
  }
  watchDemoElementData(data, assignData);

  // Vue's DOM prop patcher coerces nullish values according to the element's
  // previous property type. The JSON Forms inputs must preserve those values.
  return (schema: unknown) => ({
    onVnodeBeforeMount({ el }: VNode) {
      element = el;
      if (el) el.schema = schema;
      assignData(data());
    },
    onVnodeBeforeUpdate({ el }: VNode) {
      if (el) el.schema = schema;
    },
    onVnodeBeforeUnmount({ el }: VNode) {
      if (element === el) element = null;
    },
  });
}

function copyObjectInput(value: unknown) {
  return value != null && typeof value === 'object' ? { ...value } : value;
}
