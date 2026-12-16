import type { UISchemaElement } from '@jsonforms/core';
import { Mask, type MaskOptions, type MaskTokens } from 'maska';
import isEqual from 'lodash/isEqual';
import { computed, type Ref } from 'vue';

const defaultTokens: MaskTokens = {
  '#': { pattern: /[0-9]/ },
  '@': { pattern: /[a-zA-Z]/ },
  '*': { pattern: /[a-zA-Z0-9]/ },
};

export function isMaskPattern(value: unknown): value is string | string[] {
  if (typeof value === 'string') return value.length > 0;
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((pattern) => typeof pattern === 'string' && pattern.length > 0)
  );
}

function tokenPattern(source: unknown) {
  if (source instanceof RegExp) return new RegExp(source.source, source.flags.replace(/[gy]/g, ''));
  if (typeof source !== 'string' || source === '') return;
  try {
    return new RegExp(source, 'u');
  } catch {
    return;
  }
}

function maskTokens(specs: unknown) {
  const tokens: MaskTokens = Object.assign(Object.create(null), defaultTokens);
  if (specs == null) return { tokens, invalid: false };
  if (typeof specs !== 'object' || Array.isArray(specs)) return { tokens, invalid: true };
  let invalid = false;
  for (const [key, spec] of Object.entries(specs)) {
    if (!spec) {
      delete tokens[key];
      continue;
    }
    const pattern = tokenPattern(typeof spec === 'object' ? spec.pattern : spec);
    if (!pattern) {
      invalid = true;
      continue;
    }
    tokens[key] = {
      pattern,
      optional: spec.optional === true,
      multiple: spec.multiple === true,
      repeated: spec.repeated === true,
    };
  }
  return { tokens, invalid };
}

type MaskSettings = {
  mask?: unknown;
  tokens?: unknown;
  maskReplacers?: unknown;
  tokensReplace?: boolean;
  eager?: boolean;
  reversed?: boolean;
  returnMaskedValue?: boolean;
};

function resolveMaskSettings(options: MaskSettings, mask: unknown) {
  if (!isMaskPattern(mask)) return;
  const { tokens, invalid } = maskTokens(options.tokens ?? options.maskReplacers);
  return {
    maskOptions: {
      mask: typeof mask === 'string' ? mask : [...mask],
      tokens,
      tokensReplace: options.tokensReplace !== false,
      eager: options.eager === true,
      reversed: options.reversed === true,
    },
    invalid,
    returnMaskedValue: options.returnMaskedValue === true,
  };
}

function createResolvedMaskFormat(settings: NonNullable<ReturnType<typeof resolveMaskSettings>>) {
  const { maskOptions, invalid, returnMaskedValue } = settings;
  const engine = new Mask(maskOptions);
  const masked = (value: string) => (value === '' ? '' : engine.masked(value));
  const stored = (value: string) => {
    if (invalid || !value) return value;
    return returnMaskedValue ? masked(value) : engine.unmasked(value);
  };

  return {
    invalid,
    placeholder: typeof maskOptions.mask === 'string' ? maskOptions.mask : undefined,
    stored,
    display(value: string) {
      if (invalid) return value;
      const formatted = masked(value);
      return stored(formatted) === value ? formatted : value;
    },
    edit(raw: string, caret: number | null, inputType?: string) {
      if (invalid) return { text: raw, caret };
      return editMask(engine, raw, masked(raw), caret, inputType);
    },
  };
}

export function createMaskFormat(options: MaskSettings) {
  const settings = resolveMaskSettings(options, options.mask);
  return settings && createResolvedMaskFormat(settings);
}

export function useMaskFormat(
  options: Readonly<Ref<MaskSettings>>,
  control?: Readonly<Ref<{ uischema: UISchemaElement }>>,
) {
  const settings = computed<ReturnType<typeof resolveMaskSettings>>((previous) => {
    const mask = control ? control.value.uischema.options?.mask : options.value.mask;
    const next = resolveMaskSettings(options.value, mask);
    return isEqual(next, previous) ? previous : next;
  });
  return computed(() => settings.value && createResolvedMaskFormat(settings.value));
}

function editMask(
  engine: Mask,
  raw: string,
  text: string,
  caret: number | null,
  inputType?: string,
) {
  if (caret === null || text === raw) return { text, caret };
  if (inputType === 'deleteContentBackward') return { text, caret };
  if (inputType?.startsWith('delete')) return { text, caret: caret + text.length - raw.length };
  if (caret >= raw.length) return { text, caret: text.length };
  const count = engine.unmasked(raw.slice(0, caret)).length;
  let next = 0;
  while (next < text.length && engine.unmasked(text.slice(0, next)).length < count) next++;
  return { text, caret: next };
}

/** Apply the widget's temporal mask to completed edits. Keep an unmatched draft editable. */
export function createTemporalMaskFormat(options: MaskOptions) {
  const engine = new Mask(options);
  return {
    stored: (value: string) => value,
    display: (value: string) => value,
    edit(raw: string, caret: number | null, inputType?: string) {
      const text = raw ? engine.masked(raw) : '';
      // A mask may add separators, but dropping authored characters can turn
      // an impossible or partial date into a different value before parsing.
      let offset = 0;
      for (const character of raw) {
        const position = text.indexOf(character, offset);
        if (position < 0) return { text: raw, caret };
        offset = position + character.length;
      }
      return editMask(engine, raw, text, caret, inputType);
    },
  };
}
