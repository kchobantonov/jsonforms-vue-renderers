import { useJsonForms } from '@jsonforms/vue';
import type { ErrorObject } from 'ajv';
import { computed, nextTick, ref, watch, type ComputedRef } from 'vue';

export type CollectionPagination = boolean | { pageSize?: number; pageSizeOptions?: number[] };

const defaultPageSizes = [5, 10, 25, 50];

export function resolveArrayPagination(
  local: unknown,
  config: unknown,
  defaultEnabled = true,
): CollectionPagination {
  const scoped = config as { jsonformsExtended?: { array?: { pagination?: unknown } } } | undefined;
  const value = local ?? scoped?.jsonformsExtended?.array?.pagination;
  if (typeof value === 'boolean') return value;
  return value && typeof value === 'object' ? (value as CollectionPagination) : defaultEnabled;
}

export function resolvePageSize(pagination: CollectionPagination) {
  const size = pagination && typeof pagination === 'object' ? pagination.pageSize : undefined;
  return validSize(size) ?? 5;
}

export function resolvePageChoices(
  pagination: CollectionPagination,
  size: number,
  initialSize = size,
) {
  const choices =
    pagination && typeof pagination === 'object' ? pagination.pageSizeOptions : undefined;
  const valid = Array.isArray(choices) ? choices.filter(validSize) : [];
  return [...new Set([size, initialSize, ...(valid.length ? valid : defaultPageSizes)])].sort(
    (a, b) => a - b,
  );
}

export interface CollectionPageIssue {
  page: number;
  name: string;
  count: number;
}

export interface CollectionPagerProps {
  page: number;
  pageCount: number;
  pageSize: number;
  pageSizes: number[];
  issues: CollectionPageIssue[];
  total: number;
}

export function useCollectionPages(
  keys: ComputedRef<string[]>,
  pagination: ComputedRef<CollectionPagination>,
  path: ComputedRef<string>,
  settle: () => Promise<boolean>,
  focusRow: (name: string) => void | Promise<void>,
) {
  const form = useJsonForms(true);
  const enabled = computed(() => pagination.value !== false);
  const defaultSize = computed(() => resolvePageSize(pagination.value));
  const pageSize = ref(defaultSize.value);
  const page = ref(0);
  const pageCount = computed(() =>
    enabled.value ? Math.max(1, Math.ceil(keys.value.length / pageSize.value)) : 1,
  );
  const pageSizes = computed(() => {
    if (!enabled.value) return [];
    return resolvePageChoices(pagination.value, pageSize.value, defaultSize.value);
  });
  const visibleKeys = computed(() =>
    enabled.value
      ? keys.value.slice(page.value * pageSize.value, (page.value + 1) * pageSize.value)
      : keys.value,
  );
  const issues = computed<CollectionPageIssue[]>(() => {
    if (pageCount.value <= 1) return [];
    return collectionPageIssues(form?.core, path.value, keys.value, pageSize.value).filter(
      (issue) => issue.page !== page.value,
    );
  });

  watch(pageCount, (pages) => {
    if (page.value >= pages) page.value = pages - 1;
  });
  watch([defaultSize, enabled, path], () => {
    pageSize.value = defaultSize.value;
    page.value = 0;
  });

  async function goToPage(next: number) {
    const scope = path.value;
    if (!(await settle()) || path.value !== scope || next < 0 || next >= pageCount.value) return;
    page.value = next;
  }

  async function changePageSize(size: number) {
    const scope = path.value;
    if (!(await settle()) || path.value !== scope || !pageSizes.value.includes(size)) return;
    const first = page.value * pageSize.value;
    pageSize.value = size;
    page.value = Math.floor(first / size);
  }

  function revealIndex(index: number) {
    if (enabled.value && index >= 0) page.value = Math.floor(index / pageSize.value);
  }

  async function revealRow(resolveName: () => string | undefined) {
    const scope = path.value;
    if (!(await settle()) || path.value !== scope) return;
    const name = resolveName();
    if (name === undefined) return;
    const index = keys.value.indexOf(name);
    if (index < 0) return;
    revealIndex(index);
    await nextTick();
    if (path.value === scope && visibleKeys.value.includes(name)) await focusRow(name);
  }

  function revealIssue(name: string) {
    return revealRow(() => issues.value.find((issue) => issue.name === name)?.name);
  }

  return {
    page,
    pageCount,
    pageSize,
    pageSizes,
    visibleKeys,
    goToPage,
    changePageSize,
    revealIndex,
    issues,
    revealIssue,
    revealRow,
  };
}

function validSize(size: number | undefined) {
  return size !== undefined && Number.isInteger(size) && size > 0 ? size : undefined;
}

export function collectionPageIssues(
  core:
    | { validationMode?: string; errors?: ErrorObject[]; additionalErrors?: ErrorObject[] }
    | undefined,
  path: string,
  keys: string[],
  size: number,
) {
  const hideValidation =
    core?.validationMode === 'ValidateAndHide' || core?.validationMode === 'NoValidation';
  return pagesWithErrors(
    [...(hideValidation ? [] : (core?.errors ?? [])), ...(core?.additionalErrors ?? [])],
    path,
    keys,
    size,
  );
}

function pagesWithErrors(
  errors: ErrorObject[],
  path: string,
  keys: string[],
  size: number,
): CollectionPageIssue[] {
  const parent = path ? path.split('.') : [];
  const counts = new Map<string, number>();
  for (const error of errors) {
    const name = affectedKey(error, parent);
    if (name !== undefined) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const issues = new Map<number, CollectionPageIssue>();
  for (const [index, name] of keys.entries()) {
    const count = counts.get(name);
    if (count === undefined) continue;
    const page = Math.floor(index / size);
    const issue = issues.get(page);
    if (issue) issue.count += count;
    else issues.set(page, { page, name, count });
  }
  return [...issues.values()];
}

function affectedKey(error: ErrorObject, parent: string[]) {
  const segments = error.instancePath
    .split('/')
    .slice(1)
    .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
  if (!parent.every((key, index) => key === segments[index])) return;
  const key =
    segments[parent.length] ??
    error.propertyName ??
    error.params.additionalProperty ??
    error.params.propertyName ??
    error.params.missingProperty;
  return typeof key === 'string' ? key : undefined;
}
