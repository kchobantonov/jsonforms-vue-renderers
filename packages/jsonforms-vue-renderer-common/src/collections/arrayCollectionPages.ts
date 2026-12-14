import type { UISchemaElement } from '@jsonforms/core';
import { computed, nextTick, type Ref } from 'vue';
import { resolveArrayPagination, useCollectionPages } from './collectionPages';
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
  const pending = usePendingEdits();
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

  async function revealFirstError(index: number) {
    const scope = path.value;
    const item = entries.value[index];
    if (
      !(await pending.resolve()) ||
      path.value !== scope ||
      index >= entries.value.length ||
      !Object.is(item, entries.value[index])
    )
      return;
    expand?.();
    pages.revealIndex(index);
    await nextTick();
    if (path.value === scope) await focusItem(String(index));
  }

  return { ...pages, visibleIndices, pagerProps, addAndReveal, revealFirstError };
}
