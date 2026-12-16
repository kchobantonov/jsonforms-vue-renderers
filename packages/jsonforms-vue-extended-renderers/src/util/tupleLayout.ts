import { type JsonSchema, type UISchemaElement, isControl, isLayout } from '@jsonforms/core';
import type { ComputedRef, InjectionKey } from 'vue';
import type { TupleValueSchema } from '@chobantonov/jsonforms-vue-renderer-common';

export interface TuplePositionOptions {
  showEmptyButton?: boolean;
  restrict?: boolean;
  disableRemove?: boolean;
  okLabel?: string;
  cancelLabel?: string;
  emptyLabel?: string;
}

export interface TuplePositionBinding {
  rootSchema: JsonSchema;
  prefix: TupleValueSchema[];
  parentPath: string;
  data: readonly unknown[];
  enabled: boolean;
  readonly: boolean;
  write: (data: unknown[]) => void;
  positionOptions?: TuplePositionOptions;
}

export const TupleLayoutBinding: InjectionKey<ComputedRef<TuplePositionBinding>> = Symbol(
  'jsonforms:tuple-position-layout',
);

export function tuplePositionIndex(scope: unknown, count: number): number | undefined {
  if (typeof scope !== 'string') return;
  const match = /^#\/(?:items|prefixItems)\/(0|[1-9]\d*)$/.exec(scope);
  if (!match) return;
  const index = Number(match[1]);
  return Number.isSafeInteger(index) && index < count ? index : undefined;
}

export function tuplePlacedPositions(layout: UISchemaElement, count: number): Set<number> {
  const positions = new Set<number>();
  function visit(element: UISchemaElement) {
    if (isControl(element)) {
      const index = tuplePositionIndex(element.scope, count);
      if (index !== undefined) positions.add(index);
    } else if (isLayout(element)) {
      element.elements.forEach(visit);
    }
  }
  visit(layout);
  return positions;
}
