import type { JsonSchema } from '@jsonforms/core';

type ParseIssue = 'incomplete' | 'integer' | 'precision' | 'finite';

type NumericParseResult =
  | { kind: 'empty' }
  | { kind: 'value'; value: number }
  | { kind: 'invalid'; reason: ParseIssue };

function decimalParts(text: string) {
  const [mantissa, exponent = '0'] = text.toLowerCase().split('e');
  const [whole, fraction = ''] = mantissa.replace(/^[+-]/, '').split('.');
  const digits = (whole + fraction).replace(/^0+/, '');
  if (!digits) return { coefficient: '0', exponent: 0 };

  const significant = digits.replace(/0+$/, '');
  return {
    coefficient: (mantissa.startsWith('-') ? '-' : '') + significant,
    exponent: Number(exponent) - fraction.length + digits.length - significant.length,
  };
}

/** Finite round-trip JS numbers, with integral entries limited to safe integers. */
export function parseNumericInput(text: string, integer: boolean): NumericParseResult {
  const input = text.trim();
  if (!input) return { kind: 'empty' };
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input)) {
    return { kind: 'invalid', reason: 'incomplete' };
  }
  const value = Number(input);
  if (!Number.isFinite(value)) return { kind: 'invalid', reason: 'finite' };
  if (!hasExactPrecision(input, value)) return { kind: 'invalid', reason: 'precision' };
  if (integer && !Number.isInteger(value)) return { kind: 'invalid', reason: 'integer' };
  return { kind: 'value', value };
}

function hasExactPrecision(input: string, value: number) {
  if (Number.isInteger(value) && !Number.isSafeInteger(value)) return false;
  const original = decimalParts(input);
  const represented = decimalParts(String(value));
  return (
    original.coefficient === represented.coefficient && original.exponent === represented.exponent
  );
}

export function numericStep(schema: JsonSchema, explicit: unknown, integer: boolean) {
  const suitable = (value: unknown): value is number =>
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    (!integer || Number.isSafeInteger(value));
  return {
    value: suitable(explicit)
      ? explicit
      : suitable(schema.multipleOf)
        ? schema.multipleOf
        : integer
          ? 1
          : 0.1,
    invalid: explicit !== undefined && !suitable(explicit),
  };
}

function effectiveBound(
  inclusive: number | undefined,
  exclusive: number | boolean | undefined,
  lower: boolean,
) {
  const limit = Number.isFinite(inclusive) ? inclusive : undefined;
  if (
    typeof exclusive === 'number' &&
    Number.isFinite(exclusive) &&
    (limit === undefined || (lower ? exclusive >= limit : exclusive <= limit))
  ) {
    return { limit: exclusive, exclusive: true };
  }
  return limit === undefined ? undefined : { limit, exclusive: exclusive === true };
}

export function numericBounds(schema: JsonSchema) {
  const minimum = effectiveBound(schema.minimum, schema.exclusiveMinimum, true);
  const maximum = effectiveBound(schema.maximum, schema.exclusiveMaximum, false);
  return {
    minimum: minimum && { value: minimum.limit, exclusive: minimum.exclusive },
    maximum: maximum && { value: maximum.limit, exclusive: maximum.exclusive },
  };
}

function blocksBound(
  bound: { limit: number; exclusive: boolean },
  next: number,
  current: unknown,
  outside: (value: number, limit: number) => boolean,
) {
  const violates = (value: number) =>
    outside(value, bound.limit) || (bound.exclusive && value === bound.limit);
  if (!violates(next)) return false;
  const improves =
    typeof current === 'number' &&
    Number.isFinite(current) &&
    violates(current) &&
    outside(current, next);
  return !improves;
}

/** Allow strict improvement when an incoming value already violates a bound. */
export function numericBoundViolation(schema: JsonSchema, next: number, current: unknown) {
  const minimum = effectiveBound(schema.minimum, schema.exclusiveMinimum, true);
  const maximum = effectiveBound(schema.maximum, schema.exclusiveMaximum, false);
  if (minimum && blocksBound(minimum, next, current, (value, limit) => value < limit)) {
    return {
      key: minimum.exclusive ? 'exclusiveMinimum' : 'minimum',
      limit: minimum.limit,
    } as const;
  }
  if (maximum && blocksBound(maximum, next, current, (value, limit) => value > limit)) {
    return {
      key: maximum.exclusive ? 'exclusiveMaximum' : 'maximum',
      limit: maximum.limit,
    } as const;
  }
  return undefined;
}

/** Add decimal spellings before converting the result back to a JS number. */
export function stepNumericText(value: number, delta: number): string {
  const left = decimalParts(String(value));
  const right = decimalParts(String(delta));
  const exponent = Math.min(left.exponent, right.exponent);
  const sum =
    BigInt(left.coefficient) * 10n ** BigInt(left.exponent - exponent) +
    BigInt(right.coefficient) * 10n ** BigInt(right.exponent - exponent);
  const exact = `${sum}e${exponent}`;
  const numeric = parseNumericInput(exact, false);
  return numeric.kind === 'value' ? String(numeric.value) : exact;
}
