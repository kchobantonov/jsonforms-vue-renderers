import { mixedTreeArrayTargets } from '@chobantonov/jsonforms-vue-renderer-common';
import { resolveData } from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';

export function captureCompositeTarget(data: unknown, path: string) {
  const source: unknown = resolveData(data, path);
  const segments = path ? path.split('.') : [];
  return {
    path,
    source,
    snapshot: cloneDeep(source),
    segments,
    rows: mixedTreeArrayTargets(data, segments),
  };
}

export function isCompositeTargetCurrent(
  target: ReturnType<typeof captureCompositeTarget>,
  data: unknown,
  path: string,
) {
  if (target.path !== path) return false;
  const current: unknown = resolveData(data, path);
  if (!Object.is(target.source, current) || !isEqual(target.snapshot, current)) return false;
  const rows = mixedTreeArrayTargets(data, target.segments);
  return (
    rows.length === target.rows.length && rows.every((row, index) => row === target.rows[index])
  );
}
