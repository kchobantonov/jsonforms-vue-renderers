import type { JsonSchema } from '@jsonforms/core';

import { numericBounds, parseNumericInput } from './numericPolicy';

function decimal(value: number) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const scale = fraction.length - Number(exponent);
  return {
    coefficient: BigInt(whole + fraction) * (scale < 0 ? 10n ** BigInt(-scale) : 1n),
    scale: Math.max(0, scale),
  };
}

function floor(n: bigint, d: bigint) {
  return n / d - (n < 0n && n % d !== 0n ? 1n : 0n);
}

function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? a : gcd(b, a % b);
}

type NumericBound = { value: number; exclusive: boolean };

// A float just inside an open endpoint keeps even a sub-unit interval usable.
function adjacentFloat(value: number, direction: 1 | -1) {
  if (value === 0) return direction * Number.MIN_VALUE;
  const bits = new DataView(new ArrayBuffer(8));
  bits.setFloat64(0, value);
  const increment = value > 0 ? direction : -direction;
  bits.setBigUint64(0, bits.getBigUint64(0) + BigInt(increment));
  return bits.getFloat64(0);
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** The intersection of decimal multipleOf constraints, when exactly representable. */
export function commonMultipleOf(values: readonly (number | undefined)[]) {
  const parts = values
    .filter((value): value is number => isNumber(value) && value > 0)
    .map(decimal);
  if (!parts.length) return undefined;
  const scale = Math.max(...parts.map((part) => part.scale));
  const stride = parts.reduce((current, part) => {
    const coefficient = part.coefficient * 10n ** BigInt(scale - part.scale);
    return (current / gcd(current, coefficient)) * coefficient;
  }, 1n);
  const parsed = parseNumericInput(`${stride}e-${scale}`, false);
  return parsed.kind === 'value' ? parsed.value : undefined;
}

function continuousState(lower: NumericBound, upper: NumericBound, candidate: number | undefined) {
  const minimum = lower.exclusive ? adjacentFloat(lower.value, 1) : lower.value;
  const maximum = upper.exclusive ? adjacentFloat(upper.value, -1) : upper.value;
  const usable =
    minimum <= maximum &&
    Math.max(Math.abs(minimum), Math.abs(maximum), maximum - minimum) <= Number.MAX_SAFE_INTEGER;
  // The widgets may use a finer increment to keep short and open ranges usable.
  const step = 0;
  const accepts = (value: unknown): value is number =>
    usable && isNumber(value) && value >= minimum && value <= maximum;
  return {
    minimum,
    maximum,
    step,
    usable,
    precisionLimited: !usable && minimum <= maximum,
    position: Math.min(maximum, Math.max(minimum, candidate ?? minimum)),
    accepts,
    normalize: (value: unknown) => (accepts(value) ? value : undefined),
    mapped: undefined,
  };
}

/** A closed unit grid starts at the authored lower bound. Its native
 * coordinate is an integer index, so rounding by the widget cannot shift it. */
function unitGridState(minimum: number, upper: number, candidate: number | undefined) {
  const lower = decimal(minimum);
  const higher = decimal(upper);
  const scale = Math.max(lower.scale, higher.scale);
  const start = lower.coefficient * 10n ** BigInt(scale - lower.scale);
  const end = higher.coefficient * 10n ** BigInt(scale - higher.scale);
  const last = (end - start) / 10n ** BigInt(scale);
  const coefficient = (index: bigint) => lower.coefficient + index * 10n ** BigInt(lower.scale);
  const at = (index: bigint) => Number(`${coefficient(index)}e-${lower.scale}`);
  const maximum = at(last);
  const limit = lower.scale ? 10n ** 15n - 1n : BigInt(Number.MAX_SAFE_INTEGER);
  const usable =
    lower.coefficient >= -limit &&
    coefficient(last) <= limit &&
    last <= BigInt(Number.MAX_SAFE_INTEGER);
  const position = Math.min(maximum, Math.max(minimum, candidate ?? minimum));
  const accepts = (value: unknown): value is number =>
    usable && isNumber(value) && value >= minimum && value <= upper;
  const coordinate = (value: number) =>
    Math.min(Number(last), Math.round(Math.max(0, value - minimum)));
  const read = (value: unknown) =>
    usable && isNumber(value) && Number.isInteger(value) && value >= 0 && value <= Number(last)
      ? at(BigInt(value))
      : undefined;
  return {
    minimum,
    maximum,
    step: 1,
    position,
    usable,
    precisionLimited: !usable,
    accepts,
    normalize: (value: unknown) => (accepts(value) ? read(coordinate(value)) : undefined),
    mapped: usable ? { maximum: Number(last), coordinate, read } : undefined,
  };
}

function numberTrack(lower: NumericBound, upper: NumericBound, candidate: number | undefined) {
  if (!lower.exclusive && !upper.exclusive && upper.value - lower.value >= 1)
    return unitGridState(lower.value, upper.value, candidate);
  return continuousState(lower, upper, candidate);
}

function decimalGrid(step: number, integer: boolean) {
  const increment = decimal(step);
  const scale = integer ? 0 : increment.scale;
  const stride = integer
    ? increment.coefficient / gcd(increment.coefficient, 10n ** BigInt(increment.scale))
    : increment.coefficient;
  const units = 10n ** BigInt(scale);
  const ratio = (value: number) => {
    const input = decimal(value);
    return {
      numerator: input.coefficient * units,
      denominator: stride * 10n ** BigInt(input.scale),
    };
  };
  const at = (index: bigint) => Number(`${index * stride}e-${scale}`);
  return { scale, stride, ratio, at };
}

type DecimalGrid = ReturnType<typeof decimalGrid>;

function gridEndpoint(grid: DecimalGrid, bound: NumericBound, lower: boolean) {
  const { numerator, denominator } = grid.ratio(bound.value);
  const index = lower ? -floor(-numerator, denominator) : floor(numerator, denominator);
  if (!bound.exclusive || numerator % denominator !== 0n) return index;
  return index + (lower ? 1n : -1n);
}

const magnitude = (value: bigint) => (value < 0n ? -value : value);

function canRepresentGrid(grid: DecimalGrid, first: bigint, last: bigint) {
  if (first === last) {
    // A singleton disables stepping, so only its one value must round-trip.
    const value = grid.at(first);
    if (!isNumber(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) return false;
    const { numerator, denominator } = grid.ratio(value);
    return numerator === first * denominator;
  }

  const furthest = magnitude(first) > magnitude(last) ? magnitude(first) : magnitude(last);
  const largest = furthest * grid.stride;
  const safeInteger = BigInt(Number.MAX_SAFE_INTEGER);
  // A common bound proves every point, including the interior. Vuetify uses
  // toFixed (maximum scale 100) when it rounds stepped slider values.
  return grid.scale === 0
    ? largest <= safeInteger && (last - first) * grid.stride <= safeInteger
    : grid.scale <= 100 && largest < 10n ** 15n;
}

function resolveGridRange(
  grid: DecimalGrid,
  lower: NumericBound,
  upper: NumericBound,
  validStep: boolean,
) {
  const first = gridEndpoint(grid, lower, true);
  const last = gridEndpoint(grid, upper, false);
  const hasPositions = validStep && first <= last;
  const usable = hasPositions && canRepresentGrid(grid, first, last);
  return { first, last, usable, precisionLimited: hasPositions && !usable };
}

function gridState(
  authoredStep: number,
  integer: boolean,
  lower: NumericBound,
  upper: NumericBound,
  candidate: number | undefined,
) {
  const validStep = isNumber(authoredStep) && authoredStep > 0;
  const grid = decimalGrid(validStep ? authoredStep : 1, integer);
  const { first, last, usable, precisionLimited } = resolveGridRange(grid, lower, upper, validStep);
  const minimum = grid.at(first);
  const maximum = grid.at(last);
  const step = grid.at(1n);
  const inRange = (value: unknown): value is number =>
    usable && isNumber(value) && value >= minimum && value <= maximum;
  const accepts = (value: unknown): value is number => {
    if (!inRange(value)) return false;
    const { numerator, denominator } = grid.ratio(value);
    return numerator % denominator === 0n;
  };

  const nearest = (value: number) => {
    const { numerator, denominator } = grid.ratio(value);
    const index = floor(2n * numerator + denominator, 2n * denominator);
    return grid.at(index < first ? first : index > last ? last : index);
  };
  const normalize = (value: unknown) => {
    if (!inRange(value)) return undefined;
    if (grid.scale === 0) return accepts(value) ? value : undefined;
    const snapped = nearest(value);
    // Allow floating-point noise from the widget, while rejecting off-grid input.
    const tolerance = Math.min(
      step / 4,
      2 * Number.EPSILON * Math.max(Math.abs(value), Math.abs(snapped), step),
    );
    return Math.abs(value - snapped) <= tolerance ? snapped : undefined;
  };

  return {
    minimum,
    maximum,
    step: first === last ? 0 : step,
    position: usable && candidate !== undefined ? nearest(candidate) : minimum,
    usable,
    precisionLimited,
    accepts,
    normalize,
    mapped: undefined,
  };
}

export function sliderState(schema: JsonSchema, data: unknown) {
  const bounds = numericBounds(schema);
  const lower = bounds.minimum ?? { value: 0, exclusive: false };
  const upper = bounds.maximum ?? { value: 100, exclusive: false };
  const candidate = [data, schema.default].find(isNumber);
  const integer = schema.type === 'integer';
  const state =
    !integer && schema.multipleOf === undefined
      ? numberTrack(lower, upper, candidate)
      : gridState(schema.multipleOf ?? 1, integer, lower, upper, candidate);
  const { minimum, maximum, step, position } = state.usable
    ? state
    : { minimum: 0, maximum: 1, step: 1, position: 0 };
  return {
    minimum,
    maximum,
    step,
    position,
    usable: state.usable,
    precisionLimited: state.precisionLimited,
    singleValue: minimum === maximum,
    missing: data === undefined,
    invalid: data !== undefined && !state.accepts(data),
    accepts: state.accepts,
    normalize: state.normalize,
    mapped: state.mapped,
  };
}

/** Coordinates passed to the widget, with every event decoded before commit. */
export function sliderTrack(state: ReturnType<typeof sliderState>) {
  const { mapped, position, minimum, maximum, singleValue, step } = state;
  if (mapped) {
    return {
      minimum: 0,
      maximum: mapped.maximum,
      position: mapped.coordinate(position),
      step: 1,
      read: mapped.read,
    };
  }
  // Some widgets divide by the span even when there is only one valid value.
  const widgetMaximum = singleValue
    ? minimum + Math.max(1, Math.abs(minimum) * Number.EPSILON)
    : maximum;
  return { minimum, maximum: widgetMaximum, position, step, read: state.normalize };
}
