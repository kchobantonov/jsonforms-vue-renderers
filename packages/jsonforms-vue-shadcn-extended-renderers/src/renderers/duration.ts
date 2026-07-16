export interface DurationParts {
  weeks: number;
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export const EMPTY_DURATION_PARTS: DurationParts = {
  weeks: 0,
  years: 0,
  months: 0,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

const DURATION_REGEX =
  /^P(?:(?<years>\d+)Y)?(?:(?<months>\d+)M)?(?:(?<days>\d+)D)?(?:T(?:(?<hours>\d+)H)?(?:(?<minutes>\d+)M)?(?:(?<seconds>\d+)S)?)?$/i;
const WEEK_DURATION_REGEX = /^P(?<weeks>\d+)W$/i;
const toInt = (value?: string) => (value ? Number.parseInt(value, 10) || 0 : 0);

export const parseDuration = (value: unknown): DurationParts | null => {
  if (typeof value !== 'string' || !value.trim()) return null;
  const week = value.trim().match(WEEK_DURATION_REGEX)?.groups;
  if (week) return { ...EMPTY_DURATION_PARTS, weeks: toInt(week.weeks) };
  const parts = value.trim().match(DURATION_REGEX)?.groups;
  if (!parts || !Object.values(parts).some((part) => part !== undefined)) return null;
  return {
    weeks: 0,
    years: toInt(parts.years),
    months: toInt(parts.months),
    days: toInt(parts.days),
    hours: toInt(parts.hours),
    minutes: toInt(parts.minutes),
    seconds: toInt(parts.seconds),
  };
};

export const sanitizeDurationParts = (parts: DurationParts): DurationParts => {
  const safe = Object.fromEntries(
    Object.entries(parts).map(([key, value]) => [key, Math.max(0, Math.floor(value || 0))]),
  ) as unknown as DurationParts;
  return safe.weeks > 0 ? { ...EMPTY_DURATION_PARTS, weeks: safe.weeks } : safe;
};

export const formatDurationIso = (input: DurationParts): string => {
  const parts = sanitizeDurationParts(input);
  if (parts.weeks) return `P${parts.weeks}W`;
  const date = `${parts.years ? `${parts.years}Y` : ''}${parts.months ? `${parts.months}M` : ''}${parts.days ? `${parts.days}D` : ''}`;
  const time = `${parts.hours ? `${parts.hours}H` : ''}${parts.minutes ? `${parts.minutes}M` : ''}${parts.seconds ? `${parts.seconds}S` : ''}`;
  return date || time ? `P${date}${time ? `T${time}` : ''}` : 'P0D';
};
