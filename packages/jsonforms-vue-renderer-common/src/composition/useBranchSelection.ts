import type { JsonSchema } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { computed, shallowRef, toRaw, watchEffect } from 'vue';
import { fittingBranchIndex } from './branchValidation';
import { cardDiscriminatorIndex } from './choiceCards';
import { nearestArrayItem } from '../collections/arrayItemPath';
import type { usePendingEdits } from '../interaction/pendingEdits';

type BranchTarget = { path: string; schema: JsonSchema; rootSchema: JsonSchema; data: unknown };
type BranchChoice = BranchTarget & { index: number | null };
export type BranchRequest = BranchChoice & { item: unknown };

export function snapshotBranchRequest({ item, ...choice }: BranchRequest): BranchRequest {
  return { ...cloneDeep(choice), item };
}

export function useBranchSelection(
  target: () => BranchTarget,
  branches: () => JsonSchema[],
  onlyEnclosing: (value: unknown) => boolean,
  validator: () => Ajv | undefined,
  formData: () => unknown,
) {
  const chosen = shallowRef<BranchChoice>();
  const identified = computed(() => cardDiscriminatorIndex(branches(), target().data));
  const fittingIndex = computed(() => {
    const { data, schema, rootSchema } = target();
    return data === undefined ? -1 : fittingBranchIndex(validator(), schema, rootSchema, data);
  });

  function sameTarget(previous: BranchTarget) {
    const { path, schema, rootSchema } = target();
    return (
      path === previous.path &&
      isEqual(schema, previous.schema) &&
      isEqual(rootSchema, previous.rootSchema)
    );
  }

  const owningItem = computed(() => nearestArrayItem(formData(), target().path));

  function beginRequest(
    index: number | null,
    pendingEdits: Pick<ReturnType<typeof usePendingEdits>, 'pending' | 'resolve'>,
  ) {
    const { path, schema, rootSchema, data } = target();
    const request: BranchRequest = {
      path,
      schema,
      rootSchema,
      index,
      data: cloneDeep(data),
      item: owningItem.value,
    };
    const settlement = pendingEdits.pending.value
      ? pendingEdits.resolve(() => {
          // Capture the reducer's writes before a host change listener can replace the row.
          request.data = cloneDeep(target().data);
          request.item = owningItem.value;
        })
      : undefined;
    return { request, settlement };
  }

  function matchesRequest(request: BranchRequest) {
    return (
      sameTarget(request) &&
      Object.is(request.item, owningItem.value) &&
      isEqual(request.data, target().data)
    );
  }

  function retainsBranch(data: unknown, previousData: unknown) {
    if (data === undefined) return previousData === undefined;
    const removedBranchData = onlyEnclosing(data) && !onlyEnclosing(previousData);
    const emptyDraft = isPlainObject(data) && Object.keys(data as object).length === 0;
    if ((removedBranchData || emptyDraft) && fittingIndex.value < 0) {
      // Keep an explicitly activated empty draft while its data object is still bound.
      return toRaw(data) === toRaw(previousData);
    }
    return true;
  }

  const currentChoice = computed(() => {
    const choice = chosen.value;
    if (!choice || !sameTarget(choice)) return;
    const { data } = target();
    if (choice.index === null) return onlyEnclosing(data) ? choice : undefined;
    if (identified.value >= 0) return identified.value === choice.index ? choice : undefined;
    return retainsBranch(data, choice.data) ? choice : undefined;
  });
  watchEffect(() => {
    if (chosen.value && !currentChoice.value) chosen.value = undefined;
  });

  const cleared = computed(() => currentChoice.value?.index === null);
  const selected = computed(() => {
    const choice = currentChoice.value;
    if (choice) return choice.index;
    if (identified.value >= 0) return identified.value;
    return fittingIndex.value >= 0 ? fittingIndex.value : null;
  });
  return { chosen, cleared, selected, beginRequest, matchesRequest };
}
