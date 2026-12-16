import type { Dayjs } from 'dayjs';
import { intersectDatePickerBounds } from './datePickerBounds';

const clockViews = ['hours', 'minutes', 'seconds'] as const;

export type ClockView = (typeof clockViews)[number];

export function explicitClockViews(views: unknown): ClockView[] | undefined {
  if (!Array.isArray(views)) return undefined;
  const selected = clockViews.filter((view) => views.includes(view));
  return selected.length ? selected : undefined;
}

export function datePickerView(views: unknown, displayFormat: string): 'year' | 'month' | 'day' {
  if (Array.isArray(views)) {
    if (views.includes('day')) return 'day';
    if (views.includes('month')) return 'month';
    if (views.includes('year')) return 'year';
  }
  const tokens = displayFormat.replace(/\[[^\]]*\]/g, '');
  if (tokens.includes('D')) return 'day';
  if (tokens.includes('M')) return 'month';
  return tokens.includes('Y') ? 'year' : 'day';
}

export function formatCalendarPeriodDate(
  value: Dayjs,
  picker: 'date' | 'month' | 'year',
  bounds: { min?: string; max?: string },
  allows?: (date: string) => boolean,
): Dayjs | undefined {
  const format = 'YYYY-MM-DD';
  const start = value.startOf(picker).format(format);
  const end = value.endOf(picker).format(format);
  const { min = start, max = end } = intersectDatePickerBounds({ min: start, max: end }, bounds);
  if (min > max) return undefined;
  const date = value.format(format);
  const clamped = date < min ? min : date > max ? max : date;
  const candidate = clamped === date ? value : applyCalendarDate(value, clamped);
  if (!allows || allows(candidate.format(format))) return candidate;
  return nearestAllowedDate(candidate, min, max, allows);
}

function applyCalendarDate(value: Dayjs, date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return value
    .date(1)
    .year(year)
    .month(month - 1)
    .date(day);
}

function nearestAllowedDate(
  candidate: Dayjs,
  min: string,
  max: string,
  allows: (date: string) => boolean,
) {
  // Search by calendar days so the selected day remains stable across DST.
  for (let offset = 1; offset <= 366; offset++) {
    const before = candidate.subtract(offset, 'day');
    const after = candidate.add(offset, 'day');
    const earlier = before.format('YYYY-MM-DD');
    const later = after.format('YYYY-MM-DD');
    if (earlier < min && later > max) break;
    if (earlier >= min && allows(earlier)) return before;
    if (later <= max && allows(later)) return after;
  }
}
