export const durationComponents = [
  'years',
  'months',
  'days',
  'hours',
  'minutes',
  'seconds',
] as const;
export type DurationUnit = (typeof durationComponents)[number] | 'weeks';
export type DurationParts = Record<DurationUnit, string>;

const date = '(?:(\\d+)Y)?(?:(\\d+)M)?(?:(\\d+)D)?';
const time = '(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+)S)?';
const componentsPattern = new RegExp(`^P${date}(?:T(?=\\d)${time})?$`);
const weeksPattern = /^P(\d+)W$/;

export function durationQuantity(text: string): number | undefined {
  const quantity = Number(text);
  return /^\d+$/.test(text) && Number.isSafeInteger(quantity) ? quantity : undefined;
}

export function parseDuration(value: unknown) {
  if (typeof value !== 'string') return;
  const weeks = weeksPattern.exec(value);
  const parts = weeks?.slice(1) ?? componentsPattern.exec(value)?.slice(1);
  if (!parts?.some(Boolean) || parts.some((part) => part && durationQuantity(part) === undefined))
    return;
  return {
    weeksOnly: !!weeks,
    parts: parts.map((part) => part ?? '0'),
    units: weeks ? [] : durationComponents.filter((_, index) => parts[index] !== undefined),
  };
}

export function emptyDurationParts(): DurationParts {
  return { years: '0', months: '0', days: '0', hours: '0', minutes: '0', seconds: '0', weeks: '0' };
}

export function formatDurationParts(parts: DurationParts, weeksOnly: boolean): string {
  if (weeksOnly) {
    const weeks = Number(parts.weeks);
    return weeks ? `P${weeks}W` : 'P0D';
  }
  const unit = (key: DurationUnit, suffix: string) => {
    const count = Number(parts[key]);
    return count ? `${count}${suffix}` : '';
  };
  const date = unit('years', 'Y') + unit('months', 'M') + unit('days', 'D');
  const time = unit('hours', 'H') + unit('minutes', 'M') + unit('seconds', 'S');
  return date || time ? `P${date}${time ? `T${time}` : ''}` : 'P0D';
}

export function durationCompletions(prefix: string): string[] {
  if (!/\d$/.test(prefix)) return [];
  return ['Y', 'M', 'D', 'H', 'S', 'W']
    .map((unit) => prefix + unit)
    .filter((candidate) => parseDuration(candidate) !== undefined);
}
