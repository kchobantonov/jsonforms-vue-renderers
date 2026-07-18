import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import localeData from 'dayjs/plugin/localeData';
import localizedFormat from 'dayjs/plugin/localizedFormat';

dayjs.extend(customParseFormat);
dayjs.extend(localeData);
dayjs.extend(localizedFormat);

export const expandLocaleFormat = (format: string): string =>
  format.replace(/\b(LT|LTS|L{1,4})\b/g, (match) =>
    dayjs.localeData().longDateFormat(match),
  );

export const parseDateTime = (
  value: unknown,
  formats: string[],
): dayjs.Dayjs | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  for (const format of formats) {
    const parsed = dayjs(String(value), format, true);
    if (parsed.isValid()) return parsed;
  }
  const parsed = dayjs(String(value));
  return parsed.isValid() ? parsed : undefined;
};
