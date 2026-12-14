import { resolveData } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { computed, ref, watch, type Ref } from 'vue';
import { usePendingEdits } from '../interaction/pendingEdits';
import { useTextInput, type TextFormat } from '../controls/textInput';

dayjs.extend(customParseFormat);

export function parseTemporalText(text: unknown, format: string) {
  if (typeof text !== 'string') return undefined;
  const parsed = dayjs(text, format, true);
  if (parsed.isValid()) return parsed;

  // Strict Day.js round-trips offsets through the local timezone. Validate
  // the calendar and clock separately when the user supplied another offset.
  const zoneToken = /Z{1,2}$/.exec(format);
  if (!zoneToken) return undefined;
  const zoneFormat =
    zoneToken[0] === 'Z'
      ? /(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/
      : /(?:Z|[+-](?:[01]\d|2[0-3])[0-5]\d)$/;
  const zone = zoneFormat.exec(text);
  if (!zone || !dayjs(text.slice(0, zone.index), format.slice(0, zoneToken.index), true).isValid())
    return undefined;
  const zoned = dayjs(text, format);
  return zoned.isValid() ? zoned : undefined;
}

type TemporalDraftOptions = {
  value: () => unknown;
  displayValue?: () => string;
  inputFormat?: Readonly<Ref<TextFormat | undefined>>;
  path: () => string | undefined;
  editable: () => boolean;
  mode: () => 'date' | 'time' | 'date-time';
  displayFormat: () => string;
  saveFormat: () => string;
  onChange: (value: string | undefined) => void;
};

export function useTemporalDraft(options: TemporalDraftOptions) {
  const draft = ref<string>();
  const form = useJsonForms(true);
  const translate = useTranslator(true);
  const defaults = {
    date: 'Enter a valid date.',
    time: 'Enter a valid time.',
    'date-time': 'Enter a valid date and time.',
  };
  const error = computed(() => {
    if (draft.value === undefined) return '';
    const mode = options.mode();
    const fallback = defaults[mode];
    return translate?.value(`temporal.${mode}.invalidInput`, fallback) ?? fallback;
  });

  const target = computed(() => ({
    data: options.value(),
    display: draft.value ?? options.displayValue?.(),
    path: options.path() ?? '',
    schema: {},
    enabled: options.editable(),
    readonly: !options.editable(),
  }));
  const text = useTextInput(target, ref({}), () => {}, change, options.inputFormat);

  function discard() {
    text.cancelComposition();
    draft.value = undefined;
  }

  function containingRow() {
    const path = options.path();
    if (!path) return undefined;
    let data: unknown = form?.core?.data;
    let row: unknown;
    for (const segment of path.split('.')) {
      const child: unknown = resolveData(data, segment);
      if (Array.isArray(data)) row = child;
      data = child;
    }
    return row;
  }

  watch(
    [
      options.path,
      containingRow,
      options.value,
      options.displayFormat,
      options.saveFormat,
      options.editable,
      () => options.inputFormat?.value,
    ],
    discard,
    { flush: 'sync' },
  );
  usePendingEdits(form).register({
    cancel: discard,
    isBlocked: () => options.editable() && !!error.value,
  });

  function change(value: string | null) {
    if (!options.editable()) return;
    if (text.draftText.value !== undefined && value !== null) return;
    text.cancelComposition();
    const parsed = parseTemporalText(value, options.displayFormat());
    if (value && !parsed) {
      draft.value = value;
      return;
    }
    discard();
    options.onChange(parsed?.format(options.saveFormat()));
  }

  return {
    draft,
    inputOverride: computed(() => text.draftText.value ?? draft.value),
    error,
    change,
    discard,
    inputValue: computed(() => text.draftText.value ?? text.display.value),
    inputEvents: text.events,
  };
}
