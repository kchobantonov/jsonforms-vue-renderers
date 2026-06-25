/**
 * Framework-agnostic helpers for parsing and normalizing the attribute/property
 * values that a JSON Forms web component receives. Custom elements always
 * receive attributes as strings, while framework bindings may pass real
 * objects, so every input has to be tolerant of both shapes.
 *
 * These helpers are shared by every renderer-set web component (Vuetify,
 * PrimeVue, and any future set such as Ant Design Vue) so the parsing contract
 * stays identical across them.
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
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value as T;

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

/**
 * Parse a tri-state boolean attribute. Returns `undefined` when the value is
 * not a recognizable boolean so callers can apply their own defaulting logic
 * (e.g. deriving from a `mode`/`color-schema` option instead).
 */
export const toBoolean = (value: unknown): boolean | undefined => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
  }
  return undefined;
};

/**
 * Parse a boolean attribute with a guaranteed fallback. A bare/empty attribute
 * (`<el readonly>`) is treated as `true`.
 */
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

/**
 * The shared dark/light contract across every renderer set:
 * `mode="system" | "dark" | "light"`. Booleans and the strings `true`/`false`
 * are accepted as aliases for `dark`/`light`; anything else is `system`.
 */
export const parseMode = (
  value: boolean | string | undefined,
): 'dark' | 'light' | 'system' => {
  if (typeof value === 'boolean') return value ? 'dark' : 'light';
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'true' || normalized === 'dark') return 'dark';
  if (normalized === 'false' || normalized === 'light') return 'light';
  return 'system';
};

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
  target.dispatchEvent(
    new CustomEvent<T>(type, { detail, bubbles: true, composed: true }),
  );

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
