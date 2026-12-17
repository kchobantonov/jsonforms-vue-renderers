// Adapted from jsonforms-svelte at 1e5fbbcd1f4b7e6727e53d13da933f7bd7fc357d (MIT).

export const DEFAULT_CRON = '0 0/15 * * * *';

export const CRON_FIELDS = [
  'second',
  'minute',
  'hour',
  'dayOfMonth',
  'month',
  'dayOfWeek',
] as const;

export type CronField = (typeof CRON_FIELDS)[number];

const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

const MONTH_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export const FIELD_RANGE: Record<CronField, [number, number]> = {
  second: [0, 59],
  minute: [0, 59],
  hour: [0, 23],
  dayOfMonth: [1, 31],
  month: [1, 12],
  dayOfWeek: [0, 6],
};

function namesFor(field: CronField): readonly string[] | undefined {
  if (field === 'dayOfWeek') return DAY_NAMES;
  if (field === 'month') return MONTH_NAMES;
  return undefined;
}

const MACROS = new Map(
  Object.entries({
    '@yearly': '0 0 0 1 1 *',
    '@annually': '0 0 0 1 1 *',
    '@monthly': '0 0 0 1 * *',
    '@weekly': '0 0 0 * * 0',
    '@daily': '0 0 0 * * *',
    '@midnight': '0 0 0 * * *',
    '@hourly': '0 0 * * * *',
  }),
);

export function splitCron(expression: string): string[] | undefined {
  const trimmed = expression.trim();
  if (trimmed === '') return undefined;
  const expanded = MACROS.get(trimmed.toLowerCase()) ?? trimmed;
  const fields = expanded.split(/\s+/);
  return fields.length === 6 ? fields : undefined;
}

export function joinCron(fields: readonly string[]): string {
  return fields.join(' ');
}

function valueOf(text: string, field: CronField): number | undefined {
  const names = namesFor(field);
  if (names) {
    const index = names.indexOf(text.toUpperCase());
    if (index >= 0) return field === 'month' ? index + 1 : index;
  }
  if (!/^\d+$/.test(text)) return undefined;
  const number = Number(text);
  const [low, high] = numericRange(field);
  return number >= low && number <= high ? number : undefined;
}

function numericRange(field: CronField): [number, number] {
  return field === 'dayOfWeek' ? [0, 7] : FIELD_RANGE[field];
}

function positiveStep(text?: string) {
  if (text === undefined) return 1;
  const step = Number(text);
  return /^\d+$/.test(text) && step > 0 ? step : undefined;
}

function spanEnd(field: CronField, start: number, last: string | undefined, stepped: boolean) {
  if (last !== undefined) return valueOf(last, field);
  // A single value with a step runs from that value through the end of the field.
  return stepped ? numericRange(field)[1] : start;
}

function fieldSpan(
  token: string,
  field: CronField,
  stepped: boolean,
): [number, number] | undefined {
  if (token === '*') return numericRange(field);
  if (token === '?') {
    return field === 'dayOfMonth' || field === 'dayOfWeek' ? numericRange(field) : undefined;
  }
  const [first, last, ...rest] = token.split('-');
  if (rest.length) return undefined;
  const start = valueOf(first, field);
  if (start === undefined) return undefined;
  const end = spanEnd(field, start, last, stepped);
  return end !== undefined && end >= start ? [start, end] : undefined;
}

export function parseField(text: string, field: CronField): number[] | undefined {
  const selected = new Set<number>();
  for (const part of text.trim().split(',')) {
    const [range, step, ...extra] = part.split('/');
    const by = positiveStep(step);
    const span = fieldSpan(range, field, step !== undefined);
    if (extra.length || !by || !span) return undefined;
    const [from, to] = span;
    for (let each = from; each <= to; each += by) {
      selected.add(field === 'dayOfWeek' && each === 7 ? 0 : each);
    }
  }
  return [...selected].sort((left, right) => left - right);
}

export function labelFor(value: number, field: CronField): string {
  const names = namesFor(field);
  if (!names) return String(value);
  return field === 'month' ? names[value - 1] : names[value];
}

export function formatField(values: readonly number[], field: CronField): string {
  const [low, high] = FIELD_RANGE[field];
  const sorted = [...new Set(values)]
    .filter((value) => value >= low && value <= high)
    .sort((a, b) => a - b);
  if (sorted.length === 0 || sorted.length === high - low + 1) return '*';

  const step = namesFor(field) ? undefined : compactStep(sorted, high);
  return step ? `${sorted[0] === low ? '*' : sorted[0]}/${step}` : formatRuns(sorted, field);
}

function compactStep(sorted: number[], high: number) {
  if (sorted.length < 3) return undefined;
  const step = sorted[1] - sorted[0];
  // Writing 0,15,30 as a step would also select 45.
  if (step < 2 || sorted[sorted.length - 1] + step <= high) return undefined;
  const even = sorted.every((value, index) => value === sorted[0] + index * step);
  return even ? step : undefined;
}

function formatRuns(sorted: number[], field: CronField) {
  const parts: string[] = [];
  let index = 0;
  while (index < sorted.length) {
    let end = index;
    while (end + 1 < sorted.length && sorted[end + 1] === sorted[end] + 1) end += 1;
    const first = labelFor(sorted[index], field);
    // Two in a row is written as two: `1-2` is no shorter than `1,2` and reads as less.
    if (end - index >= 2) parts.push(`${first}-${labelFor(sorted[end], field)}`);
    else for (let each = index; each <= end; each += 1) parts.push(labelFor(sorted[each], field));
    index = end + 1;
  }
  return parts.join(',');
}

function validMonthDay(value: string) {
  if (value === 'L' || value === 'LW') return true;
  const offset = /^L-(\d+)$/.exec(value);
  if (offset) return Number(offset[1]) <= 30;
  const weekday = /^(\d+)W$/.exec(value);
  return !!weekday && valueOf(weekday[1], 'dayOfMonth') !== undefined;
}

function validWeekday(value: string) {
  if (value === 'L') return true;
  const ordinal = /^(\d|[A-Z]{3})(?:L|#[1-5])$/.exec(value);
  if (ordinal) return valueOf(ordinal[1], 'dayOfWeek') !== undefined;
  // Read a wrapping weekday range as text so its authored order is preserved.
  const span = /^([^/,-]+)-([^/,-]+)(?:\/(\d+))?$/.exec(value);
  return (
    !!span &&
    valueOf(span[1], 'dayOfWeek') !== undefined &&
    valueOf(span[2], 'dayOfWeek') !== undefined &&
    positiveStep(span[3]) !== undefined
  );
}

function validField(value: string, field: CronField): boolean {
  if (parseField(value, field) !== undefined) return true;
  const special =
    field === 'dayOfMonth' ? validMonthDay : field === 'dayOfWeek' ? validWeekday : undefined;
  return (
    !!special &&
    value
      .split(',')
      .every((part) => parseField(part, field) !== undefined || special(part.toUpperCase()))
  );
}

export function cronProblem(expression: string): CronField | 'sixFields' | undefined {
  const fields = splitCron(expression);
  if (!fields) return 'sixFields';
  const bad = CRON_FIELDS.findIndex((field, index) => !validField(fields[index], field));
  return bad < 0 ? undefined : CRON_FIELDS[bad];
}

export type CronPeriod = 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second';

const BY_PERIOD: ReadonlyArray<readonly [CronPeriod, CronField]> = [
  ['year', 'month'],
  ['month', 'dayOfMonth'],
  ['week', 'dayOfWeek'],
  ['day', 'hour'],
  ['hour', 'minute'],
  ['minute', 'second'],
];

function isEvery(text: string, field: CronField): boolean {
  const values = parseField(text, field);
  const [low, high] = FIELD_RANGE[field];
  return values !== undefined && values.length === high - low + 1;
}

export function periodOf(fields: readonly string[]): CronPeriod {
  for (const [period, field] of BY_PERIOD) {
    if (!isEvery(fields[CRON_FIELDS.indexOf(field)], field)) return period;
  }
  return 'second';
}

export function fieldsForPeriod(period: CronPeriod): CronField[] {
  const from = BY_PERIOD.findIndex(([each]) => each === period);
  if (from < 0) return [];
  return (
    BY_PERIOD.slice(from)
      .map(([, field]) => field)
      // A weekly schedule picks weekdays, not days of the month.
      .filter((field) => !(period === 'week' && field === 'dayOfMonth'))
  );
}

export function sameExpression(left: string, right: string): boolean {
  if (left.trim() === right.trim()) return true;
  const a = splitCron(left);
  const b = splitCron(right);
  if (!a || !b) return false;
  return CRON_FIELDS.every((field, index) => {
    const one = parseField(a[index], field);
    const other = parseField(b[index], field);
    if (one === undefined || other === undefined) return a[index] === b[index];
    return one.length === other.length && one.every((value, at) => value === other[at]);
  });
}

export const NOTHING_CHOSEN: readonly string[] = ['*', '*', '*', '*', '*', '*'];

const COARSENESS: Record<CronField, number> = {
  month: 0,
  dayOfMonth: 1,
  dayOfWeek: 1,
  hour: 2,
  minute: 3,
  second: 4,
};

export function standDown(fields: readonly string[], period: CronPeriod): string[] {
  const shown = new Set(fieldsForPeriod(period));
  return CRON_FIELDS.map((field, index) => (shown.has(field) ? (fields[index] ?? '*') : '*'));
}

export function withTimeDefaults(fields: readonly string[], changed: CronField): string[] {
  const from = COARSENESS[changed];
  return CRON_FIELDS.map((field, index) => {
    const text = fields[index] ?? '*';
    const isTime = field === 'hour' || field === 'minute' || field === 'second';
    if (!isTime || COARSENESS[field] <= from || !isEvery(text, field)) return text;
    return formatField([FIELD_RANGE[field][0]], field);
  });
}

export const isCron = (expression: string) => cronProblem(expression) === undefined;
