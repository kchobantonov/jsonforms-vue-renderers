import {
  useTemporalInputMask,
  createTemporalMaskFormat,
  parseTemporalText,
  useTemporalDraft,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import { expandLocaleFormat, parseDateTime } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, type Ref } from 'vue';

const timeFormats = ['HH:mm:ss.SSSZ', 'HH:mm:ss.SSS', 'HH:mm:ssZ', 'HH:mm:ss'];
const profiles = {
  date: {
    option: 'dateSaveFormat',
    fallback: 'YYYY-MM-DD',
    formats: ['YYYY-MM-DD'],
    displayOption: 'dateFormat',
    display: 'L',
    displayFallback: 'YYYY-MM-DD',
  },
  time: {
    option: 'timeSaveFormat',
    fallback: 'HH:mm:ssZ',
    formats: timeFormats,
    displayOption: 'timeFormat',
    display: 'LT',
    displayFallback: 'H:mm',
  },
  'date-time': {
    option: 'dateTimeSaveFormat',
    fallback: 'YYYY-MM-DDTHH:mm:ssZ',
    formats: timeFormats.map((format) => `YYYY-MM-DDT${format}`),
    displayOption: 'dateTimeFormat',
    display: 'L LT',
    displayFallback: 'YYYY-MM-DD HH:mm',
  },
} as const;

type TemporalOptions = Readonly<Ref<Record<string, unknown>>>;
type TemporalTarget = Readonly<
  Ref<{
    path: string;
    schema: JsonSchema;
    uischema?: ControlElement;
    label?: string;
    data?: unknown;
    errors?: string;
    enabled: boolean;
    readonly: boolean;
  }>
>;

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
  control: TemporalTarget;
  appliedOptions: TemporalOptions;
  options: Readonly<Ref<TemporalMaskOptions | null>>;
  vuetifyProps: (path: string) => Record<string, unknown>;
  adaptValue: (value: unknown) => unknown;
  onChange: (value: string | undefined) => void;
};

export function useVuetifyTemporalCellInput(
  {
    cell,
    appliedOptions,
    onChange,
  }: {
    cell: TemporalTarget;
    appliedOptions: TemporalOptions;
    onChange: (value: string | undefined) => void;
  },
  mode: keyof typeof profiles,
  clearValue: string | undefined,
) {
  const profile = profiles[mode];
  const editable = computed(() => cell.value.enabled && !cell.value.readonly);
  const display = computed(() => {
    const configured = appliedOptions.value[profile.displayOption];
    const format = typeof configured === 'string' ? configured : profile.display;
    return (
      expandLocaleFormat(format) ??
      (typeof configured === 'string' ? configured : profile.displayFallback)
    );
  });
  const save = computed(() => {
    const configured = appliedOptions.value[profile.option];
    return typeof configured === 'string' ? configured : profile.fallback;
  });
  const data = computed(() => cell.value.data);
  const parsedValue = computed(() => {
    const formats = [save.value, display.value, ...profile.formats];
    const value = data.value;
    if (mode === 'date')
      return formats.map((format) => parseTemporalText(value, format)).find(Boolean);
    return parseDateTime(value as Parameters<typeof parseDateTime>[0], formats);
  });
  const draft = useTemporalDraft({
    value: () => cell.value.data,
    schemaFormat: () => cell.value.schema.format,
    displayValue: () => parsedValue.value?.format(display.value) ?? String(cell.value.data ?? ''),
    path: () => cell.value.path,
    editable: () => editable.value,
    inputFormat: useTemporalInputMask(
      () => display.value,
      () => appliedOptions.value.mask !== false,
    ),
    mode: () => mode,
    displayFormat: () => display.value,
    saveFormat: () => save.value,
    onChange: (value) => onChange(value ?? clearValue),
  });
  return { ...draft, display, save, editable, parsedValue };
}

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
  const tableCellLabel = useTableCellLabel();
  const accessibleLabel = computed(() => {
    const { label, uischema } = binding.control.value;
    return (uischema?.options?.tableCell === true ? tableCellLabel() : undefined) ?? label;
  });
  const saveFormat = () => {
    const configured = binding.appliedOptions.value[profile.option];
    return typeof configured === 'string' ? configured : profile.fallback;
  };
  const draft = useTemporalDraft({
    value: () => binding.control.value.data,
    schemaFormat: () => binding.control.value.schema.format,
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
    inputFormat: useTemporalInputMask(
      displayFormat,
      () => binding.options.value !== null,
      (format) => {
        const options = binding.options.value;
        return options ? createTemporalMaskFormat(monthMask(options, format)) : undefined;
      },
    ),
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
      return mergeProps(
        draft.inputEvents,
        {
          'aria-label': props.label ?? accessibleLabel.value,
          'aria-labelledby': props.label || accessibleLabel.value ? null : undefined,
        },
        props,
        {
          adornments: binding.appliedOptions.value,
          'aria-invalid': error ? 'true' : undefined,
          'error-messages': error,
        },
      );
    },
  };
}
