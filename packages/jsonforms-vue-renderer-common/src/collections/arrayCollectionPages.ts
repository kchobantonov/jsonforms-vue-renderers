import type { UISchemaElement } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, nextTick, type Ref } from 'vue';
import {
  collectionPageIssues,
  resolveArrayPagination,
  useCollectionPages,
} from './collectionPages';
import { usePendingEdits } from '../interaction/pendingEdits';

interface CollectionControl {
  data?: unknown;
  path: string;
  config?: unknown;
  uischema: UISchemaElement;
}

export function useArrayCollectionPages(
  control: Ref<CollectionControl>,
  defaultPagination: boolean,
  focusItem: (name: string) => void | Promise<void>,
  expand?: () => void,
  trackItem?: (index: number) => (() => number | undefined) | undefined,
) {
  const path = computed(() => control.value.path);
  const entries = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
  const keys = computed(() => entries.value.map((_, index) => String(index)));
  const pagination = computed(() =>
    resolveArrayPagination(
      control.value.uischema.options?.pagination,
      control.value.config,
      defaultPagination,
    ),
  );
  const form = useJsonForms(true);
  const pending = usePendingEdits(form);
  const pages = useCollectionPages(keys, pagination, path, pending.resolve, focusItem);
  const visibleIndices = computed(() => pages.visibleKeys.value.map(Number));
  const pagerProps = computed(() => ({
    page: pages.page.value,
    pageCount: pages.pageCount.value,
    pageSize: pages.pageSize.value,
    pageSizes: pages.pageSizes.value,
    issues: pages.issues.value,
    total: entries.value.length,
  }));

  async function addAndReveal(add: () => void) {
    const scope = path.value;
    if (!(await pending.resolve()) || path.value !== scope) return;
    const previous = entries.value.length;
    add();
    await nextTick();
    if (path.value === scope && entries.value.length > previous) {
      expand?.();
      pages.revealIndex(previous);
    }
  }

  function trackUnchangedItem(index: number) {
    if (index < 0 || index >= entries.value.length) return;
    const scope = path.value;
    const item = entries.value[index];
    return () => {
      if (
        path.value === scope &&
        index < entries.value.length &&
        Object.is(item, entries.value[index])
      ) {
        return index;
      }
    };
  }

  function hasItemError(index: number) {
    return collectionPageIssues(form?.core, path.value, [String(index)], 1).length > 0;
  }

  async function revealTrackedItem(index: number) {
    const locate = (trackItem ?? trackUnchangedItem)(index);
    if (!locate || !(await pending.resolve())) return;
    const resolve = () => {
      const current = locate();
      if (current !== undefined && hasItemError(current)) return current;
    };
    const target = resolve();
    if (target === undefined) return;
    expand?.();
    pages.revealIndex(target);
    await nextTick();
    if (resolve() === target) await focusItem(String(target));
  }

  function revealIssue(name: string) {
    if (pages.issues.value.some((issue) => issue.name === name)) {
      return revealTrackedItem(Number(name));
    }
  }

  return {
    ...pages,
    visibleIndices,
    pagerProps,
    addAndReveal,
    revealFirstError: revealTrackedItem,
    revealIssue,
  };
}
