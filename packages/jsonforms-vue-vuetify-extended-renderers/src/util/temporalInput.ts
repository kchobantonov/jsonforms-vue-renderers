import {
  createTemporalMaskFormat,
  parseTemporalText,
  useTemporalDraft,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, mergeProps, type Ref } from 'vue';

const timeFormats = ['HH:mm:ss.SSSZ', 'HH:mm:ss.SSS', 'HH:mm:ssZ', 'HH:mm:ss'];
const profiles = {
  date: { option: 'dateSaveFormat', fallback: 'YYYY-MM-DD', formats: ['YYYY-MM-DD'] },
  time: { option: 'timeSaveFormat', fallback: 'HH:mm:ssZ', formats: timeFormats },
  'date-time': {
    option: 'dateTimeSaveFormat',
    fallback: 'YYYY-MM-DDTHH:mm:ssZ',
    formats: timeFormats.map((format) => `YYYY-MM-DDT${format}`),
  },
} as const;

type TemporalMaskOptions = Parameters<typeof createTemporalMaskFormat>[0];

function monthMask(options: TemporalMaskOptions, format: string): TemporalMaskOptions {
  if (!/(^|[^M])M(?!M)/.test(format.replace(/\[[^\]]*\]/g, ''))) return options;
  // The upstream variable-width month mask uses /1/ for its first digit.
  // Keep its conditional second digit for 10–12 and accept single-digit months.
  const month = Object.entries(options.tokens ?? {}).find(
    ([, token]) => token.pattern.source === '1',
  );
  if (!month) return options;
  const [key, token] = month;
  return { ...options, tokens: { ...options.tokens, [key]: { ...token, pattern: /[1-9]/ } } };
}

type TemporalBinding = {
  control: Readonly<
    Ref<{ path: string; data?: unknown; errors?: string; enabled: boolean; readonly: boolean }>
  >;
  appliedOptions: Readonly<Ref<Record<string, unknown>>>;
  options: Readonly<Ref<TemporalMaskOptions | null>>;
  vuetifyProps: (path: string) => Record<string, unknown>;
  adaptValue: (value: unknown) => unknown;
  onChange: (value: string | undefined) => void;
};

export type TemporalInputBinding = {
  temporalDraftValue: string;
  changeTemporalDraft: (value: string | null) => void;
  discardTemporalDraft: () => void;
};

// The temporal draft owns input masking, using the widget's mask options.
export const temporalMaskDirective = {};

export const temporalInputModel = {
  get(this: TemporalInputBinding) {
    return this.temporalDraftValue;
  },
  set(this: TemporalInputBinding, value: string | null) {
    this.changeTemporalDraft(value);
  },
};

export function useVuetifyTemporalInput(
  binding: TemporalBinding,
  mode: keyof typeof profiles,
  displayFormat: () => string,
) {
  const profile = profiles[mode];
  const saveFormat = () => {
    const configured = binding.appliedOptions.value[profile.option];
    return typeof configured === 'string' ? configured : profile.fallback;
  };
  const draft = useTemporalDraft({
    value: () => binding.control.value.data,
    displayValue: () => {
      const value = binding.control.value.data;
      if (typeof value !== 'string') return '';
      const format = displayFormat();
      const parsed = [saveFormat(), format, ...profile.formats]
        .map((candidate) => parseTemporalText(value, candidate))
        .find(Boolean);
      return parsed?.format(format) ?? value;
    },
    path: () => binding.control.value.path,
    editable: () => binding.control.value.enabled && !binding.control.value.readonly,
    inputFormat: computed(() => {
      const options = binding.options.value;
      return options ? createTemporalMaskFormat(monthMask(options, displayFormat())) : undefined;
    }),
    mode: () => mode,
    displayFormat,
    saveFormat,
    onChange(value) {
      if (!Object.is(binding.adaptValue(value), binding.control.value.data)) {
        binding.onChange(value);
      }
    },
  });
  return {
    temporalDraftValue: draft.inputValue,
    changeTemporalDraft: draft.change,
    discardTemporalDraft: draft.discard,
    vuetifyProps(path: string) {
      const props = binding.vuetifyProps(path);
      if (path !== 'v-text-field') return props;
      const error = draft.error.value || binding.control.value.errors;
      return mergeProps(draft.inputEvents, props, {
        adornments: binding.appliedOptions.value,
        'aria-invalid': error ? 'true' : undefined,
        'error-messages': error,
      });
    },
  };
}
