/**
 * Framework-agnostic helpers for parsing and normalizing the attribute/property
 * values that a JSON Forms web component receives. Custom elements always
 * receive attributes as strings, while framework bindings may pass real
 * objects, so every input has to be tolerant of both shapes.
 *
 * Every renderer-set web component uses these helpers for consistent parsing.
 */

export type JsonInput = unknown;

/**
 * Minimal plain-object check used by the property validators. Intentionally
 * dependency-free so the common package does not pull in lodash.
 */
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Parse a value that is expected to be JSON. Strings are JSON-parsed; anything
 * else is returned as-is. Empty/nullish values fall back to `fallback`.
 */
export const parseJson = <T>(value: JsonInput, fallback: T): T => {
  if (typeof value !== 'string') return (value ?? fallback) as T;
  if (!value.length) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

/**
 * Normalize a JSON-ish value: parse strings when possible, otherwise return the
 * original value untouched (so a non-JSON string survives as a string).
 *
 * Returns `any` deliberately: these values flow straight into JsonForms props
 * (schema/uischema/config/data) which are themselves loosely typed.
 */
export const normalizeJson = (value: JsonInput): any => {
  if (typeof value !== 'string') return value;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/**
 * `data` is special: it may legitimately be a primitive (string, number) so we
 * never coerce it to a fallback — we only attempt to JSON-parse strings.
 */
export const parseData = (value: JsonInput): any => normalizeJson(value);

const booleanValues = new Map<unknown, boolean>([
  [true, true],
  [false, false],
  ['true', true],
  ['false', false],
]);

/**
 * Parse a tri-state boolean attribute. Returns `undefined` when the value is
 * not a recognizable boolean so callers can apply their own defaulting logic
 * (e.g. deriving from a `mode`/`color-schema` option instead).
 */
export const toBoolean = (value: unknown): boolean | undefined =>
  booleanValues.get(typeof value === 'string' ? value.toLowerCase() : value);

/**
 * Parse a boolean attribute, treating an empty value (`<el readonly>`) as true.
 * An undefined fallback preserves the absence of a recognized boolean.
 */
export const parseBoolean = <T extends boolean | undefined>(
  value: unknown,
  fallback: T,
): boolean | T => value === '' || (toBoolean(value) ?? fallback);

type ColorMode = 'dark' | 'light' | 'system';
const colorModes = new Map<unknown, ColorMode>([
  ['dark', 'dark'],
  ['light', 'light'],
  ['true', 'dark'],
  ['false', 'light'],
  [true, 'dark'],
  [false, 'light'],
]);

/**
 * The shared dark/light contract across every renderer set:
 * `mode="system" | "dark" | "light"`. Booleans and the strings `true`/`false`
 * are accepted as aliases for `dark`/`light`; anything else is `system`.
 */
export const parseMode = (value: unknown): ColorMode =>
  colorModes.get(typeof value === 'string' ? value.trim().toLowerCase() : value) ?? 'system';

/**
 * Dispatch a composed, bubbling `CustomEvent` on the web component host so that
 * consumers outside the shadow DOM can listen for it. Returns `false` when the
 * target is not an event target.
 */
export const dispatchHostEvent = <T>(
  target: EventTarget | null | undefined,
  type: string,
  detail: T,
): boolean =>
  target instanceof EventTarget &&
  target.dispatchEvent(new CustomEvent<T>(type, { detail, bubbles: true, composed: true }));

/**
 * Property validator for attributes that must be a JSON object (or a string
 * that parses to one). `null`/`undefined` are allowed.
 */
export const jsonObjectValidator = (value: unknown): boolean => {
  try {
    const obj = typeof value === 'string' ? JSON.parse(value) : value;
    return obj == null || isPlainObject(obj);
  } catch {
    return false;
  }
};

/**
 * Property validator for attributes that must be a JSON array (or a string that
 * parses to one). `null`/`undefined` are allowed.
 */
export const jsonArrayValidator = (value: unknown): boolean => {
  try {
    const obj = typeof value === 'string' ? JSON.parse(value) : value;
    return obj == null || Array.isArray(obj);
  } catch {
    return false;
  }
};
