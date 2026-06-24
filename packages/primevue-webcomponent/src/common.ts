export type JsonInput = unknown;

export const parseJson = <T>(value: JsonInput, fallback: T): T => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value as T;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const parseData = (value: JsonInput): unknown => {
  if (typeof value !== 'string') return value;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export const parseBoolean = (
  value: boolean | string | undefined,
  fallback: boolean,
): boolean => {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return fallback;
  if (value === '' || value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  return fallback;
};

export const parseMode = (
  value: boolean | string | undefined,
): 'dark' | 'light' | 'system' => {
  if (typeof value === 'boolean') return value ? 'dark' : 'light';
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'true' || normalized === 'dark') return 'dark';
  if (normalized === 'false' || normalized === 'light') return 'light';
  return 'system';
};

export const dispatchHostEvent = <T>(
  target: EventTarget | null | undefined,
  type: string,
  detail: T,
): boolean =>
  target instanceof EventTarget &&
  target.dispatchEvent(
    new CustomEvent<T>(type, { detail, bubbles: true, composed: true }),
  );
