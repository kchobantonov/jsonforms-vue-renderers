import isEqual from 'lodash/isEqual';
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
