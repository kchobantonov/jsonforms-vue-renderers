import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import localeData from 'dayjs/plugin/localeData';
import localizedFormat from 'dayjs/plugin/localizedFormat';
import utc from 'dayjs/plugin/utc';

dayjs.extend(customParseFormat);
dayjs.extend(localeData);
dayjs.extend(localizedFormat);
dayjs.extend(utc);

export const expandLocaleFormat = (format: string): string =>
  format.replace(/\b(LT|LTS|L{1,4})\b/g, (match) => dayjs.localeData().longDateFormat(match));

function offsetToken(format: string) {
  return [...format.matchAll(/\[[^\]]*\]|ZZ?/g)].find(([part]) => part.startsWith('Z'));
}

/** A JSON Schema time or date-time may save a fixed zone as a literal suffix. */
export function literalClockOffset(format: string) {
  return /\[(Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)\]$/.exec(format)?.[1];
}

export function parseLiteralClockWallTime(value: unknown, format: string) {
  if (typeof value !== 'string' || !literalClockOffset(format)) return;
  const wall = dayjs.utc(value, format, true);
  if (wall.isValid()) return wall;
}

function replaceToken(format: string, token: RegExpExecArray, replacement: string) {
  return format.slice(0, token.index) + replacement + format.slice(token.index + token[0].length);
}

function offsetMinutes(zone: string) {
  if (zone === 'Z') return 0;
  const digits = zone.replace(':', '');
  const minutes = Number(digits.slice(1, 3)) * 60 + Number(digits.slice(3));
  return zone.startsWith('-') ? -minutes : minutes;
}

function parseExplicitOffset(text: string, format: string, token: RegExpExecArray) {
  const pattern =
    token[0] === 'Z' ? /Z|[+-](?:[01]\d|2[0-3]):[0-5]\d/g : /Z|[+-](?:[01]\d|2[0-3])[0-5]\d/g;
  const wallFormat = replaceToken(format, token, '');
  for (const offset of text.matchAll(pattern)) {
    const zone = offset[0];
    const wallText = text.slice(0, offset.index) + text.slice(offset.index + zone.length);
    // The clock is wall time at the supplied offset, even inside a local DST gap.
    const wall = dayjs.utc(wallText, wallFormat, true);
    if (!wall.isValid() || wall.format(replaceToken(format, token, `[${zone}]`)) !== text) continue;
    return { wall, zone, minutes: offsetMinutes(zone) };
  }
}

export function parseClockInputAtOffset(text: unknown, format: string, targetOffset: string) {
  if (typeof text !== 'string' || !text) return;
  const token = offsetToken(format);
  if (token) {
    const source = parseExplicitOffset(text, format, token);
    return source?.wall.add(offsetMinutes(targetOffset) - source.minutes, 'minute');
  }
  const wall = dayjs.utc(text, format, true);
  if (!wall.isValid()) return;
  const sourceOffset = literalClockOffset(format);
  return sourceOffset
    ? wall.add(offsetMinutes(targetOffset) - offsetMinutes(sourceOffset), 'minute')
    : wall;
}

export function parseTemporalText(text: unknown, format: string) {
  if (typeof text !== 'string') return undefined;
  const token = offsetToken(format);
  if (token) {
    const offset = parseExplicitOffset(text, format, token);
    return offset?.wall.subtract(offset.minutes, 'minute').local();
  }
  const parsed = dayjs(text, format, true);
  return parsed.isValid() ? parsed : undefined;
}

export function formatTemporalOffset(text: unknown, formats: string[], output: string) {
  const token = offsetToken(output);
  if (!token || typeof text !== 'string') return;
  for (const format of formats) {
    const inputToken = offsetToken(format);
    if (!inputToken) continue;
    const offset = parseExplicitOffset(text, format, inputToken);
    if (!offset) continue;
    return formatClockPickerValue(offset.wall, output, offset.zone);
  }
}

/** A picker whose input shows an offset edits the clock in that fixed offset. */
export function storedClockPickerOffset(
  value: unknown,
  display: string,
  save: string,
  mode: 'time' | 'date-time',
) {
  const literal = literalClockOffset(save);
  if (literal) return literal;
  if (typeof value !== 'string' || !offsetToken(display) || !offsetToken(save)) return;
  for (const format of [save, display, ...temporalFormatProfiles[mode].formats]) {
    const token = offsetToken(format);
    if (!token) continue;
    const offset = parseExplicitOffset(value, format, token);
    if (offset) return offset.zone;
  }
}

export function formatClockPickerValue(value: Dayjs, format: string, offset?: string) {
  const token = offset && offsetToken(format);
  if (!token || !offset) return value.format(format);
  const compact = offset.replace(':', '');
  const zone =
    compact === 'Z' || token[0] === 'ZZ' ? compact : `${compact.slice(0, 3)}:${compact.slice(3)}`;
  return value.format(replaceToken(format, token, `[${zone}]`));
}

/** Keep the stored occurrence when the picker edits a repeated local hour. */
export function retainDateTimeOccurrence(candidate: Dayjs, current?: Dayjs | null) {
  const hourFormat = 'YYYY-MM-DD[T]HH';
  if (!current || current.format(hourFormat) !== candidate.format(hourFormat)) return candidate;
  const milliseconds = (value: Dayjs) =>
    value.minute() * 60_000 + value.second() * 1000 + value.millisecond();
  const edited = current.add(milliseconds(candidate) - milliseconds(current), 'millisecond');
  const clockFormat = 'YYYY-MM-DD[T]HH:mm:ss.SSS';
  return edited.format(clockFormat) === candidate.format(clockFormat) ? edited : candidate;
}

export const temporalFormatProfiles = {
  date: {
    display: 'dateFormat',
    save: 'dateSaveFormat',
    defaultDisplay: 'L',
    defaultSave: 'YYYY-MM-DD',
    formats: ['YYYY-MM-DD'],
  },
  time: {
    display: 'timeFormat',
    save: 'timeSaveFormat',
    defaultDisplay: 'LT',
    defaultSave: 'HH:mm:ssZ',
    formats: ['HH:mm:ss.SSSZ', 'HH:mm:ssZ', 'HH:mm:ss.SSS', 'HH:mm:ss', 'HH:mm'],
  },
  'date-time': {
    display: 'dateTimeFormat',
    save: 'dateTimeSaveFormat',
    defaultDisplay: 'L LT',
    defaultSave: 'YYYY-MM-DDTHH:mm:ssZ',
    formats: [
      'YYYY-MM-DDTHH:mm:ss.SSSZ',
      'YYYY-MM-DDTHH:mm:ssZ',
      'YYYY-MM-DDTHH:mm:ss',
      'YYYY-MM-DD HH:mm:ss',
    ],
  },
} as const;
