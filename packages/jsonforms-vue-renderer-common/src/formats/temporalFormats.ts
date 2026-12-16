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

export function parseTemporalText(text: unknown, format: string) {
  if (typeof text !== 'string') return undefined;
  const parsed = dayjs(text, format, true);
  if (parsed.isValid()) return parsed;

  // Strict Day.js round-trips offsets through the local timezone. Validate
  // the calendar and clock in UTC so the host time zone cannot reject a
  // wall time that exists at the supplied fixed offset.
  const zoneToken = /Z{1,2}$/.exec(format);
  if (!zoneToken) return undefined;
  const zoneFormat =
    zoneToken[0] === 'Z'
      ? /(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/
      : /(?:Z|[+-](?:[01]\d|2[0-3])[0-5]\d)$/;
  const zone = zoneFormat.exec(text);
  if (
    !zone ||
    !dayjs.utc(text.slice(0, zone.index), format.slice(0, zoneToken.index), true).isValid()
  )
    return undefined;
  const zoned = dayjs(text, format);
  return zoned.isValid() ? zoned : undefined;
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
    formats: ['HH:mm:ss', 'HH:mm'],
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
