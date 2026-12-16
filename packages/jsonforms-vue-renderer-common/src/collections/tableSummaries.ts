import {
  getCombinedErrorMessage,
  getErrorTranslator,
  getTranslator,
  isControl,
  isEnumControl,
  isOneOfEnumControl,
  mapStateToLabelProps,
  type JsonFormsSubStates,
  type JsonFormsRendererRegistryEntry,
  toDataPathSegments,
  type ControlElement,
  type JsonSchema,
  type LabelElement,
  type RankedTester,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import startCase from 'lodash/startCase';
import { computed, type Ref } from 'vue';
import { hasExpressions, splitTemplate } from '../label/interpolate';
import { resolveLabelContent } from '../label/labelContent';
import { markdownPlainText } from '../label/markdownPresentation';
import { compositeSummary } from '../composition/compositeSummary';
import { resolveEditorDetail } from '../composition/editorDetail';
import { displayableCellErrors } from '../validation/cellErrors';
import { hasPathPrefix } from '../validation/errorPaths';

export function labelCellSummary(value: unknown): LabelElement | undefined {
  if (value && typeof value === 'object' && 'type' in value && value.type === 'Label') {
    return value as LabelElement;
  }
}

export const compositeCellTester: RankedTester = (ui, schema, context) => {
  if (labelCellSummary(ui.options?.summary)) return 30;
  if (!Array.isArray(schema?.type) || schema.type.length < 2) return 1;

  // A cell is already bound to its value schema. Keep closed choices in their
  // specialized editor and open other multi-type values in the detail editor.
  const control = { ...ui, type: 'Control', scope: '#' };
  return isEnumControl(control, schema, context) || isOneOfEnumControl(control, schema, context)
    ? 1
    : 6;
};

export interface TableColumn {
  field: string;
  scope?: string;
  headerName?: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
}

export function tableColumnTitle(schema: JsonSchema, column: TableColumn): string {
  return (
    column.headerName ??
    schema.properties?.[column.field]?.title ??
    (column.field ? startCase(column.field) : (schema.title ?? 'Value'))
  );
}

function positiveWidth(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

function portableColumnOptions(column: TableColumn): TableColumn {
  const { field, scope, headerName, width, minWidth, maxWidth } = column;
  const min = positiveWidth(minWidth);
  const max = positiveWidth(maxWidth);
  return {
    field,
    ...(scope === '#' && { scope }),
    ...(typeof headerName === 'string' && { headerName }),
    ...(positiveWidth(width) !== undefined && { width }),
    ...(min !== undefined && { minWidth: min }),
    ...(max !== undefined && { maxWidth: Math.max(min ?? 0, max) }),
  };
}

export function tableColumns(
  schema: JsonSchema,
  authored: readonly unknown[] | undefined,
): TableColumn[] {
  const properties = schema.type === 'object' ? Object.keys(schema.properties ?? {}) : [''];
  if (!Array.isArray(authored)) return properties.map((field) => ({ field }));
  const seen = new Set<string>();
  return authored.flatMap((entry) => {
    if (!entry || typeof entry !== 'object' || !('field' in entry)) return [];
    const column = entry as TableColumn;
    const { field, scope } = column;
    if (typeof field !== 'string' || seen.has(field)) return [];
    if (!properties.includes(field) && scope !== '#') return [];
    seen.add(field);
    return [portableColumnOptions(column)];
  });
}

function exposedDetailPaths(element: UISchemaElement, base: string[]): string[][] {
  if (isControl(element)) return [[...base, ...toDataPathSegments(element.scope)]];
  const { elements } = element as UISchemaElement & { elements?: UISchemaElement[] };
  return (elements ?? []).flatMap((child) => exposedDetailPaths(child, base));
}

export interface CompositeCell {
  uischema: ControlElement;
  path: string;
  schema: JsonSchema;
  data: unknown;
  errors: string;
  enabled: boolean;
  readonly: boolean;
  renderers?: JsonFormsRendererRegistryEntry[];
}

export function useCompositeCellSummary(cell: Ref<CompositeCell>) {
  const form = useJsonForms();
  const state = { jsonforms: form };
  const translate = (key: string, message = '', params?: Record<string, unknown>) =>
    getTranslator()(state)(key, message, params) ?? message;
  const options = computed(() => cell.value.uischema.options);
  const labelSummary = computed(() => labelCellSummary(options.value?.summary));
  const explicitDetail = computed<string | UISchemaElement | undefined>(
    () => options.value?.detail,
  );
  const detail = computed(() => {
    const { schema, path, uischema } = cell.value;
    return resolveEditorDetail(
      explicitDetail.value,
      form.uischemas ?? [],
      schema,
      path,
      form.core?.schema ?? schema,
      { type: 'Control', scope: '#', label: false },
      uischema.scope,
    );
  });
  const canOpen = computed(() =>
    labelSummary.value
      ? !!explicitDetail.value && cell.value.enabled && !cell.value.readonly
      : cell.value.enabled,
  );
  const editName = computed(() => {
    const label = cell.value.schema.title ?? translate('composite.summary.details', 'details');
    return translate('composite.edit', `Edit ${label}`, { label }).replace('{label}', () => label);
  });
  const eligibleErrors = computed(() => {
    const path = cell.value.path;
    const base = path ? path.split('.') : [];
    const entries = displayableCellErrors(form.core, base);
    const paths = explicitDetail.value ? exposedDetailPaths(detail.value, base) : [];
    const eligible = labelSummary.value
      ? entries.filter(({ target }) => paths.some((scope) => hasPathPrefix(target, scope)))
      : entries;
    return eligible.map(({ error }) => error);
  });
  const detailErrorCount = computed(() => eligibleErrors.value.length);
  const detailErrors = computed(() => {
    if (!form.core) return labelSummary.value ? '' : cell.value.errors;
    return getCombinedErrorMessage(
      eligibleErrors.value,
      getErrorTranslator()(state),
      getTranslator()(state),
      cell.value.schema,
      cell.value.uischema,
      cell.value.path,
    );
  });
  const showTypeIndicator = computed(
    () => (options.value?.showTypeIndicator ?? form.config?.showTypeIndicator) === true,
  );
  const presentation = computed(() =>
    compositeSummary(
      cell.value.data,
      options.value?.summary,
      cell.value.schema,
      form.core?.schema ?? cell.value.schema,
      translate,
    ),
  );
  const summary = computed(() => presentation.value.text);
  return {
    canOpen,
    detail,
    detailErrorCount,
    detailErrors,
    editName,
    labelSummary,
    presentation,
    showTypeIndicator,
    summary,
    translate,
  };
}

export function labelSummaryText(
  form: JsonFormsSubStates,
  label: LabelElement,
  path: string,
  item: unknown,
  context: unknown,
  evaluator: Parameters<typeof resolveLabelContent>[0]['evaluator'],
): string {
  const mapped = mapStateToLabelProps({ jsonforms: form }, { uischema: label, path });
  if (!mapped.visible) return '';
  const text = mapped.text ?? '';
  if (label.options?.interpolate === true && !evaluator && hasExpressions(splitTemplate(text))) {
    return '';
  }
  const result = resolveLabelContent({
    text,
    options: label.options,
    config: mapped.config,
    form,
    evaluator,
    item: () => item,
    context: () => context,
  });
  return label.options?.markup === 'markdown'
    ? markdownSummaryText(result.text, mapped.config)
    : result.text;
}

function markdownSummaryText(text: string, config: JsonFormsSubStates['config']) {
  const markup = config?.jsonformsExtended?.markup?.markdown;
  if (markup?.enabled === false) return text;
  return markdownPlainText(text, {
    profile: markup?.profile,
    allowImages: markup?.allowImages,
    allowHtml: markup?.allowHtml,
    urlPolicy: config?.jsonformsExtended?.security?.urlPolicy,
  });
}

export function tableCellOptions(options: ControlElement['options'], field: string) {
  const {
    cells,
    columnDefs: _columns,
    pagination: _pagination,
    rowDetail: _rowDetail,
    agGridOptions: _grid,
    ...defaults
  } = options ?? {};
  if (defaults.variant === 'ag-grid') delete defaults.variant;
  return { ...defaults, ...cells?.[field] };
}
