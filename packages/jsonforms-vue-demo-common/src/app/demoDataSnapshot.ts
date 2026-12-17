import isEqual from 'lodash/isEqual';
import { toRaw } from 'vue';
import { cloneDemoValue } from './clone';

export function createDemoDataSnapshot(initial?: unknown) {
  let snapshot = cloneDemoValue(initial);
  return {
    changed: (value: unknown) => !isEqual(value, snapshot),
    remember: (value: unknown) => {
      snapshot = cloneDemoValue(value);
    },
  };
}

export function createDemoExampleDataCache() {
  const values = new WeakMap<object, unknown>();
  return {
    restore(example: object, authored: unknown) {
      const key = toRaw(example);
      return cloneDemoValue(values.has(key) ? values.get(key) : authored);
    },
    remember(example: object, data: unknown) {
      values.set(toRaw(example), cloneDemoValue(data));
    },
  };
}
