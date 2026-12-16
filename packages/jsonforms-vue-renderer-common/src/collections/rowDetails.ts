import {
  composePaths,
  findUISchema,
  getTranslator,
  resolveData,
  UPDATE_DATA,
  update,
  type CoreActions,
  type JsonFormsUISchemaRegistryEntry,
  type UISchemaElement,
  type mapStateToArrayControlProps,
} from '@jsonforms/core';
import { useDispatch, useJsonForms } from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import {
  computed,
  nextTick,
  onScopeDispose,
  provide,
  ref,
  shallowRef,
  watch,
  type Ref,
  type ComputedRef,
} from 'vue';
import { collectionPageIssues } from './collectionPages';
import { rowsAfterItemEdits, type ArrayItemEdit } from './arrayItemEdits';
import { usePendingEdits } from '../interaction/pendingEdits';

type ArrayControl = ReturnType<typeof mapStateToArrayControlProps>;

export interface DetailDialogOptions {
  width?: number | string;
  height?: number | string;
  draggable?: boolean;
  resizable?: boolean;
  maximizable?: boolean;
}

interface RowDetailOptions {
  presentation: 'dialog' | 'panel';
  placement?: 'right' | 'bottom';
  collapsed?: boolean;
  resizable?: boolean;
  detail?: UISchemaElement;
  dialog?: DetailDialogOptions;
  okLabel?: string;
  cancelLabel?: string;
}

export interface DetailDraft {
  resolve: () => Promise<boolean>;
  cancel: () => void;
  value: () => unknown;
}

interface RowSelection {
  index: number;
  source: unknown;
  rows: unknown[];
}

interface RowDialog {
  selection: RowSelection;
  snapshot: unknown;
  path: string;
  focusRegion?: HTMLElement;
}

function detailOptions(value: unknown): RowDetailOptions | undefined {
  if (!value || typeof value !== 'object' || !('presentation' in value)) return;
  if (value.presentation === 'dialog' || value.presentation === 'panel') {
    return value as RowDetailOptions;
  }
}

export function findTableRowDetail(
  { schema, rootSchema, uischema }: Pick<ArrayControl, 'schema' | 'rootSchema' | 'uischema'>,
  rowPath: string,
  registry: JsonFormsUISchemaRegistryEntry[],
) {
  return findUISchema(
    registry,
    schema,
    uischema.scope,
    rowPath,
    'VerticalLayout',
    { ...uischema, options: { detail: detailOptions(uischema.options?.rowDetail)?.detail } },
    rootSchema,
  );
}

function locateDetailRow(selection: RowSelection, rows: unknown[]): number | undefined {
  const { index, source } = selection;
  if (selection.rows === rows && Object.is(rows[index], source)) return index;
  const matches = (list: unknown[]) => list.filter((entry) => Object.is(entry, source)).length;
  if (matches(selection.rows) !== 1 || matches(rows) !== 1) return;
  return rows.findIndex((entry) => Object.is(entry, source));
}

function isRowIndex(index: number, length: number) {
  return Number.isInteger(index) && index >= 0 && index < length;
}

function restoreRowFocus(findTarget: () => HTMLElement | undefined, region?: HTMLElement) {
  let focused = findTarget();
  focused?.focus({ preventScroll: true });
  const root = focused?.getRootNode();
  if (!region || !(root instanceof Document || root instanceof ShadowRoot)) return;

  // Grid updates can replace an action after the dialog and the table have rendered.
  let frame: number | undefined;
  const queue = () => {
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const active = root.activeElement;
      if (active && active !== document.body && active !== focused) return;
      const target = findTarget();
      if (target === active) return;
      focused = target;
      focused?.focus({ preventScroll: true });
    });
  };
  const observer = new MutationObserver(queue);
  observer.observe(region, { childList: true, subtree: true });
  region.addEventListener('focusout', queue);
  const dispose = () => {
    observer.disconnect();
    region.removeEventListener('focusout', queue);
    if (frame !== undefined) cancelAnimationFrame(frame);
    clearTimeout(timeout);
  };
  const timeout = setTimeout(dispose, 500);
  // The initial focus can also be lost before observation starts.
  queue();
  return dispose;
}

export interface RowDetailState {
  options: ComputedRef<RowDetailOptions | undefined>;
  isPanel: ComputedRef<boolean>;
  visible: ComputedRef<boolean>;
  selectedIndex: ComputedRef<number | undefined>;
  dialogIndex: ComputedRef<number | undefined>;
  rowPath: ComputedRef<string>;
  layout: ComputedRef<UISchemaElement>;
  readonly: ComputedRef<boolean>;
  dialogOptions: ComputedRef<DetailDialogOptions>;
  issues: ComputedRef<ReturnType<typeof collectionPageIssues>>;
  dialog: Ref<RowDialog | undefined>;
  draft: Ref<DetailDraft | undefined>;
  stale: ComputedRef<boolean>;
  text(key: string, message: string, params?: Record<string, unknown>): string;
  dispatchRowEdit(action: CoreActions): void;
  isScopedRowUpdate(previous: unknown[], current: unknown[], index: number): boolean;
  trackRow(index: number): (() => number | undefined) | undefined;
  registerTrigger(element: HTMLElement, index: () => number | undefined): () => void;
  select(index: number, reveal?: boolean, trigger?: HTMLElement): Promise<void>;
  mutate(index: number, action: (index: number) => void): Promise<void>;
  mutateRows(indices: readonly number[], action: (indices: number[]) => void): Promise<void>;
  toggle(): Promise<void>;
  close(restoreFocus?: boolean): void;
  apply(): Promise<void>;
}

export function useRowDetails(control: Ref<ArrayControl>): RowDetailState {
  const form = useJsonForms();
  const dispatch = useDispatch();
  const pending = usePendingEdits(form);
  const arrayPath = computed(() => control.value.path);
  const options = computed(() => detailOptions(control.value.uischema.options?.rowDetail));
  const isPanel = computed(() => options.value?.presentation === 'panel');
  const panelOpen = ref(false);
  const visible = computed(() => isPanel.value && panelOpen.value);
  const selected = shallowRef<RowSelection>();
  const dialog = shallowRef<RowDialog>();
  const draft = shallowRef<DetailDraft>();
  const triggers = new Map<HTMLElement, () => number | undefined>();
  let stopRestoringFocus: (() => void) | undefined;
  onScopeDispose(() => stopRestoringFocus?.());
  const rows = computed<unknown[]>(() => {
    const value = resolveData(form.core?.data, arrayPath.value);
    return Array.isArray(value) ? value : [];
  });
  const selectedIndex = computed(() => selected.value?.index);
  const rowPath = computed(
    () => dialog.value?.path ?? composePaths(arrayPath.value, String(selectedIndex.value)),
  );
  const layout = computed(() =>
    findTableRowDetail(control.value, rowPath.value, form.uischemas ?? []),
  );
  const readonly = computed(() => !control.value.enabled || control.value.readonly === true);
  const dialogOptions = computed<DetailDialogOptions>(() => ({
    ...control.value.config?.jsonformsExtended?.dialog,
    ...options.value?.dialog,
  }));
  const issues = computed(() =>
    options.value
      ? collectionPageIssues(
          form.core,
          arrayPath.value,
          rows.value.map((_, index) => String(index)),
          1,
        )
      : [],
  );
  const text = (key: string, message: string, params?: Record<string, unknown>) => {
    const translated = getTranslator()({ jsonforms: form })(key, message, params) ?? message;
    return translated.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      String(params?.[name] ?? placeholder),
    );
  };

  function remember(index: number): RowSelection {
    return { index, source: rows.value[index], rows: rows.value };
  }

  let editing: number | undefined;
  const scopedEdits = new WeakMap<unknown[], ArrayItemEdit>();

  function isScopedRowUpdate(previous: unknown[], current: unknown[], index: number) {
    return rowsAfterItemEdits(previous, current, index, scopedEdits) === current;
  }

  function indexAfterEdits(target: RowSelection) {
    const current = rows.value;
    const version = rowsAfterItemEdits(target.rows, current, target.index, scopedEdits);
    if (version === current) return target.index;
    const source = version[target.index];
    if (source && typeof source === 'object') {
      return locateDetailRow({ ...target, rows: version, source }, current);
    }
  }

  function trackRow(index: number) {
    if (!isRowIndex(index, rows.value.length)) return;
    const scope = arrayPath.value;
    const target = remember(index);
    return () => (scope === arrayPath.value ? indexAfterEdits(target) : undefined);
  }

  // Only scoped writes from this table's descendants can replace a row in
  // place during a flush. A host replacement must still prove its identity.
  function dispatchRowEdit(action: CoreActions) {
    const before = rows.value;
    const prefix = arrayPath.value ? arrayPath.value + '.' : '';
    const path = action.type === UPDATE_DATA ? action.path : '';
    const item = path?.startsWith(prefix) ? path.slice(prefix.length).split('.')[0] : '';
    const index = /^\d+$/.test(item) ? Number(item) : undefined;
    editing = index === selectedIndex.value ? index : undefined;
    try {
      dispatch(action);
    } finally {
      editing = undefined;
    }
    const after = rows.value;
    if (index !== undefined && before !== after && before.length === after.length) {
      scopedEdits.set(before, { rows: after, index });
    }
  }
  provide('dispatch', dispatchRowEdit);

  watch(
    rows,
    (next) => {
      const selection = selected.value;
      if (!selection) return;
      const index = locateDetailRow(selection, next) ?? editing;
      selected.value = index !== undefined && index < next.length ? remember(index) : undefined;
    },
    { flush: 'sync' },
  );
  watch(
    [arrayPath, () => options.value?.presentation],
    () => {
      selected.value = undefined;
      panelOpen.value = options.value?.collapsed !== true;
      close(false);
    },
    { immediate: true, flush: 'sync' },
  );

  const currentDialogIndex = computed(() => {
    const active = dialog.value;
    if (!active) return;
    const index = locateDetailRow(active.selection, rows.value);
    if (index !== undefined && isEqual(rows.value[index], active.snapshot)) return index;
  });
  const stale = computed(() => !!dialog.value && currentDialogIndex.value === undefined);
  const dialogIndex = computed(() => currentDialogIndex.value ?? dialog.value?.selection.index);

  function registerTrigger(element: HTMLElement, index: () => number | undefined) {
    triggers.set(element, index);
    return () => {
      triggers.delete(element);
    };
  }

  function selectionRequest(index: number, reveal: boolean) {
    const presentation = options.value?.presentation;
    if (!presentation || !isRowIndex(index, rows.value.length) || dialog.value) return;
    stopRestoringFocus?.();
    if (presentation === 'panel' && index === selectedIndex.value && !reveal) return;
    return { scope: arrayPath.value, presentation, target: remember(index) };
  }

  function displaySelection(selection: RowSelection, reveal: boolean, trigger?: HTMLElement) {
    if (isPanel.value) {
      selected.value = selection;
      if (reveal) panelOpen.value = true;
      return;
    }
    dialog.value = {
      selection,
      snapshot: cloneDeep(selection.source),
      path: composePaths(arrayPath.value, String(selection.index)),
      focusRegion: trigger?.closest<HTMLElement>('.jsonforms-detail-frame') ?? undefined,
    };
  }

  async function select(index: number, reveal = false, trigger?: HTMLElement) {
    const request = selectionRequest(index, reveal);
    if (!request || !(await pending.resolve())) return;
    if (
      dialog.value ||
      request.scope !== arrayPath.value ||
      options.value?.presentation !== request.presentation
    )
      return;
    const resolved = indexAfterEdits(request.target);
    if (resolved !== undefined) displaySelection(remember(resolved), reveal, trigger);
  }

  async function mutateRows(indices: readonly number[], action: (indices: number[]) => void) {
    if (
      readonly.value ||
      !indices.length ||
      indices.some((index) => !isRowIndex(index, rows.value.length))
    )
      return;
    const scope = arrayPath.value;
    const targets = indices.map(remember);
    if (!(await pending.resolve())) return;
    await nextTick();
    if (pending.pending.value || readonly.value || scope !== arrayPath.value) return;
    const resolved = targets.map(indexAfterEdits);
    if (resolved.every((index): index is number => index !== undefined)) action(resolved);
  }

  const mutate = (index: number, action: (index: number) => void) =>
    mutateRows([index], ([target]) => action(target));

  async function toggle() {
    const scope = arrayPath.value;
    if ((await pending.resolve()) && scope === arrayPath.value && isPanel.value) {
      panelOpen.value = !panelOpen.value;
    }
  }

  function close(restoreFocus = true) {
    const active = dialog.value;
    finishDialog(restoreFocus, active && locateDetailRow(active.selection, rows.value));
  }

  function finishDialog(restoreFocus: boolean, index?: number) {
    const region = dialog.value?.focusRegion;
    draft.value?.cancel();
    dialog.value = undefined;
    stopRestoringFocus?.();
    if (!restoreFocus) return;
    const findTarget = () => {
      const trigger =
        index === undefined
          ? undefined
          : [...triggers].find(
              ([element, rowIndex]) => element.isConnected && rowIndex() === index,
            )?.[0];
      return trigger ?? region;
    };
    void nextTick(() => {
      if (!dialog.value) stopRestoringFocus = restoreRowFocus(findTarget, region);
    });
  }

  function editableDialogIndex(active: RowDialog, editor: DetailDraft) {
    if (dialog.value !== active || draft.value !== editor || readonly.value) return;
    return currentDialogIndex.value;
  }

  async function apply() {
    const active = dialog.value;
    const editor = draft.value;
    if (!active || !editor || editableDialogIndex(active, editor) === undefined) return;
    if (!(await editor.resolve())) return;
    const index = editableDialogIndex(active, editor);
    if (index === undefined) return;
    const value = editor.value();
    if (!isEqual(active.snapshot, value)) {
      dispatchRowEdit(update(composePaths(arrayPath.value, String(index)), () => cloneDeep(value)));
    }
    finishDialog(true, index);
  }

  pending.register({ isBlocked: () => !!dialog.value, cancel: () => close(false) });

  return {
    options,
    isPanel,
    visible,
    selectedIndex,
    dialogIndex,
    rowPath,
    layout,
    readonly,
    dialogOptions,
    issues,
    dialog,
    draft,
    stale,
    text,
    dispatchRowEdit,
    isScopedRowUpdate,
    trackRow,
    registerTrigger,
    select,
    mutate,
    mutateRows,
    toggle,
    close,
    apply,
  };
}
