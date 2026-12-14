import type { Layout, UISchemaElement } from '@jsonforms/core';
import type { CSSProperties } from 'vue';
import { presentationWarning, type UIDiagnostic } from '../validation/uiDiagnostics';

type Options = Record<string, unknown>;
type Dimension = string | number;
type Direction = 'row' | 'column';

const containerKeys = ['gap', 'gridColumns', 'wrap', 'minItemWidth', 'align', 'justify'];
const constraints = ['minWidth', 'maxWidth', 'minHeight', 'maxHeight'] as const;
const alignment = ['start', 'center', 'end', 'stretch'];
const justification = ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'];

const defaultsOf = (config: unknown) =>
  (config as { jsonformsExtended?: { layoutDefaults?: Options } } | undefined)?.jsonformsExtended
    ?.layoutDefaults;

const dimension = (value: unknown): value is Dimension =>
  typeof value === 'number'
    ? Number.isFinite(value) && value >= 0
    : typeof value === 'string' && value.trim() !== '';

const css = (value: Dimension) => (typeof value === 'number' ? `${value}px` : value.trim());

const positiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

const positiveInteger = (value: unknown): value is number =>
  positiveNumber(value) && Number.isInteger(value);

const itemOptions = (element: UISchemaElement): Options | undefined => element.options?.layout;
const hasLegacyColumns = (element: UISchemaElement) =>
  typeof element.options?.columns === 'number' || element.options?.columns === 'auto';

export function hasPortableLayoutOptions(layout: Layout, config: unknown) {
  const defaults = defaultsOf(config);
  return (
    layout.options?.resizable !== undefined ||
    containerKeys.some(
      (key) => layout.options?.[key] !== undefined || defaults?.[key] !== undefined,
    ) ||
    layout.elements.some((element) =>
      Boolean(itemOptions(element) || hasLegacyColumns(element) || element.type === 'Spacer'),
    )
  );
}

function diagnose(diagnostics: UIDiagnostic[], message: string, index?: number) {
  diagnostics.push(
    presentationWarning(
      'layout-sizing',
      index === undefined ? message : `Layout child ${index + 1}: ${message}`,
    ),
  );
}

function resolveOption<T>(
  authored: Options | undefined,
  defaults: Options | undefined,
  key: string,
  valid: (value: unknown) => value is T,
  diagnostics: UIDiagnostic[],
): T | undefined {
  const candidates = [
    [authored?.[key], `options.${key}`],
    [defaults?.[key], `jsonformsExtended.layoutDefaults.${key}`],
  ] as const;
  for (const [value, source] of candidates) {
    if (valid(value)) return value;
    if (value !== undefined) diagnose(diagnostics, `${source} is invalid and was ignored.`);
  }
}

const alignmentIn =
  (choices: string[]) =>
  (value: unknown): value is string =>
    typeof value === 'string' && choices.includes(value);

function resolveGrid(
  options: Options | undefined,
  defaults: Options | undefined,
  direction: Direction,
  diagnostics: UIDiagnostic[],
) {
  if (direction === 'row') {
    return resolveOption(options, defaults, 'gridColumns', positiveInteger, diagnostics) ?? 16;
  }
  if (options?.gridColumns !== undefined) {
    diagnose(diagnostics, 'gridColumns has no effect in a vertical layout.');
  }
}

function resolveWrap(
  options: Options | undefined,
  defaults: Options | undefined,
  splitter: boolean,
  diagnostics: UIDiagnostic[],
) {
  const wrap = resolveOption(
    options,
    defaults,
    'wrap',
    (value) => typeof value === 'boolean',
    diagnostics,
  );
  if (!splitter || !wrap) return wrap;
  diagnostics.push(
    presentationWarning('splitLayout.wrapUnsupported', 'wrap is unsupported in a splitter.'),
  );
  return false;
}

function diagnoseResizable(
  options: Options | undefined,
  splitter: boolean,
  diagnostics: UIDiagnostic[],
) {
  const value = options?.resizable;
  if (value === undefined) return;
  if (!splitter) {
    diagnose(diagnostics, 'options.resizable has no effect outside a split layout.');
  } else if (typeof value !== 'boolean') {
    diagnose(diagnostics, 'options.resizable must be a boolean and was ignored.');
  }
}

export function resolveLayoutSizing(
  options: Options | undefined,
  config: unknown,
  direction: Direction,
  splitter = false,
) {
  const defaults = defaultsOf(config);
  const diagnostics: UIDiagnostic[] = [];
  const gap = resolveOption(options, defaults, 'gap', dimension, diagnostics) ?? 16;
  const grid = resolveGrid(options, defaults, direction, diagnostics);
  const wrap = resolveWrap(options, defaults, splitter, diagnostics);
  const minimum =
    direction === 'row'
      ? resolveOption(options, defaults, 'minItemWidth', dimension, diagnostics)
      : undefined;
  const align = resolveOption(options, undefined, 'align', alignmentIn(alignment), diagnostics);
  const justify = resolveOption(
    options,
    undefined,
    'justify',
    alignmentIn(justification),
    diagnostics,
  );
  diagnoseResizable(options, splitter, diagnostics);
  const style: CSSProperties = {
    display: 'flex',
    flexDirection: direction,
    width: '100%',
    padding: 0,
    minWidth: 0,
    gap: css(gap),
    flexWrap: wrap ? 'wrap' : 'nowrap',
    alignItems: align,
    justifyContent: justify,
  };
  return { direction, gap, grid, minimum, splitter, style, diagnostics };
}

function spanBasis(span: number, grid: number, gap: Dimension) {
  const percent = (span / grid) * 100;
  return span === grid ? '100%' : `calc(${percent}% - ${(grid - span) / grid} * ${css(gap)})`;
}

export function spacerDimension(element: UISchemaElement, fallback: Dimension = 32): Dimension {
  const size = (element as UISchemaElement & { size?: unknown }).size;
  return dimension(size) ? size : fallback;
}

function itemBasis(
  options: { fixed?: Dimension; span?: number; weight?: number; spacer?: Dimension },
  layout: ReturnType<typeof resolveLayoutSizing>,
) {
  const { fixed, span, weight, spacer } = options;
  const { grid, gap } = layout;
  const horizontal = layout.direction === 'row';
  const fixedBasis = (size: Dimension) => `0 ${horizontal ? 1 : 0} ${css(size)}`;
  if (fixed !== undefined) return fixedBasis(fixed);
  if (span !== undefined && grid !== undefined) return `0 1 ${spanBasis(span, grid, gap)}`;
  if (weight !== undefined) return `${weight} 1 ${horizontal ? '0px' : 'auto'}`;
  if (spacer !== undefined) return fixedBasis(spacer);
  return horizontal ? '1 1 0px' : '0 0 auto';
}

function validated<T>(value: unknown, valid: (value: unknown) => value is T, warn: () => void) {
  if (valid(value)) return value;
  if (value !== undefined) warn();
}

function resolveSpan(value: unknown, grid: number | undefined, warn: (message: string) => void) {
  const span = validated(value, positiveInteger, () => warn('span must be a positive integer.'));
  if (span === undefined) return;
  if (grid === undefined) {
    warn('span has no effect in a vertical layout.');
    return;
  }
  if (span > grid) warn(`span ${span} was clamped to gridColumns ${grid}.`);
  return Math.min(span, grid);
}

function itemDimensions(
  options: Options | undefined,
  layout: ReturnType<typeof resolveLayoutSizing>,
  warn: (message: string) => void,
) {
  const measure = (key: string) =>
    validated(options?.[key], dimension, () => warn(`${key} must be a non-negative dimension.`));
  const horizontal = layout.direction === 'row';
  const fixed = measure(horizontal ? 'width' : 'height');
  const crossKey = horizontal ? 'height' : 'width';
  const crossSize = measure(crossKey);
  return {
    fixed,
    crossStyle: { [crossKey]: crossSize === undefined ? undefined : css(crossSize) },
    measure,
  };
}

function itemMode(
  options: Options | undefined,
  layout: ReturnType<typeof resolveLayoutSizing>,
  warn: (message: string) => void,
) {
  const hasSplitSpan = layout.splitter && options?.span !== undefined;
  const span = hasSplitSpan ? undefined : resolveSpan(options?.span, layout.grid, warn);
  const authoredWeight = validated(options?.weight, positiveNumber, () =>
    warn('weight must be greater than zero.'),
  );
  const weight = hasSplitSpan ? undefined : authoredWeight;
  return { span, weight, hasSplitSpan };
}

function warnConflictingModes(
  modes: { fixed?: Dimension; span?: number; weight?: number },
  warn: (message: string) => void,
) {
  const active = Object.entries(modes)
    .filter(([, value]) => value !== undefined)
    .map(([mode]) => mode);
  if (active.length > 1) {
    warn(`Multiple sizing modes (${active.join(', ')}); using ${active[0]}.`);
  }
}

export function resolveLayoutItem(
  element: UISchemaElement,
  index: number,
  layout: ReturnType<typeof resolveLayoutSizing>,
) {
  const diagnostics: UIDiagnostic[] = [];
  const warn = (message: string) => diagnose(diagnostics, message, index);
  const options = itemOptions(element);
  const { fixed, crossStyle, measure } = itemDimensions(options, layout, warn);
  const { span, weight, hasSplitSpan } = itemMode(options, layout, warn);
  const modes = { fixed, span, weight };
  warnConflictingModes(modes, warn);
  const spacer = !hasSplitSpan && element.type === 'Spacer' ? spacerDimension(element) : undefined;
  const style: CSSProperties = {
    minWidth: layout.minimum === undefined ? 0 : css(layout.minimum),
    flex: itemBasis({ ...modes, spacer }, layout),
    ...crossStyle,
  };

  if (hasLegacyColumns(element)) warn('options.columns is ignored. Use options.layout.span.');
  if (hasSplitSpan) {
    diagnostics.push(
      presentationWarning(
        'splitLayout.spanUnsupported',
        `Layout child ${index + 1}: span has no effect in a splitter.`,
      ),
    );
  }
  for (const key of constraints) {
    const value = measure(key);
    if (value !== undefined) style[key] = css(value);
  }
  return { style, diagnostics };
}
