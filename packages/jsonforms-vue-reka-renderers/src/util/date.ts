import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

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
