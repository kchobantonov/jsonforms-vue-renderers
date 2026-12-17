import { resolveData } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import dayjs from 'dayjs';
import { computed, ref, watch, type Ref } from 'vue';
import { usePendingEdits } from '../interaction/pendingEdits';
import { useTextInput, type TextFormat } from '../controls/textInput';
import { watchUIDiagnostics } from '../validation/uiDiagnostics';

import { readClockPickerValue } from './clockPickerBounds';
import {
  formatClockPickerValue,
  formatTemporalOffset,
  literalClockOffset,
  parseClockInputAtOffset,
  parseTemporalText,
  temporalFormatProfiles,
} from './temporalFormats';

type TemporalDraftOptions = {
  value: () => unknown;
  schemaFormat?: () => string | undefined;
  displayValue?: () => string;
  inputFormat?: Readonly<Ref<TextFormat | undefined>>;
  path: () => string | undefined;
  editable: () => boolean;
  mode: () => 'date' | 'time' | 'date-time';
  displayFormat: () => string;
  saveFormat: () => string;
  onChange: (value: string | undefined) => void;
};

const datePattern = String.raw`\d{4}-\d{2}-\d{2}`;
const timePattern = String.raw`\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)`;
const temporalSavePatterns = new Map([
  ['date', new RegExp(`^${datePattern}$`)],
  ['time', new RegExp(`^${timePattern}$`, 'i')],
  ['date-time', new RegExp(`^${datePattern}[T ]${timePattern}$`, 'i')],
]);
const saveFormatSample = dayjs('2001-02-03T04:05:06.789');

function watchTemporalSaveFormat({ schemaFormat, saveFormat, path }: TemporalDraftOptions) {
  if (!schemaFormat) return;
  watchUIDiagnostics(
    () => {
      const format = schemaFormat();
      const pattern = format && temporalSavePatterns.get(format);
      if (!pattern) return [];
      const save = saveFormat();
      const example = saveFormatSample.format(save);
      if (pattern.test(example)) return [];
      return [
        {
          code: 'temporal.saveFormatInvalid',
          severity: 'warning',
          message: `The save format "${save}" produces "${example}", which does not match the schema format "${format}".`,
          details: { path: path(), schemaFormat: format, saveFormat: save, example },
        },
      ];
    },
    (diagnostic) => JSON.stringify(diagnostic.details),
  );
}

export function useTemporalDraft(options: TemporalDraftOptions) {
  watchTemporalSaveFormat(options);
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

  const saveOffset = computed(() =>
    options.mode() === 'date' ? undefined : literalClockOffset(options.saveFormat()),
  );
  const formattedOffset = computed(() => {
    const value = options.value();
    const save = options.saveFormat();
    const display = options.displayFormat();
    const formats = [save, display, ...temporalFormatProfiles[options.mode()].formats];
    const offset = saveOffset.value;
    if (!offset) return formatTemporalOffset(value, formats, display);
    const wall = readClockPickerValue(value, save, offset, () =>
      formats.map((format) => parseTemporalText(value, format)).find(Boolean),
    );
    if (wall) return formatClockPickerValue(wall, display, offset);
  });

  const target = computed(() => ({
    data: options.value(),
    display: draft.value ?? formattedOffset.value ?? options.displayValue?.(),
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
    const displayFormat = options.displayFormat();
    const saveFormat = options.saveFormat();
    const offset = saveOffset.value;
    const saved = offset
      ? parseClockInputAtOffset(value, displayFormat, offset)?.format(saveFormat)
      : (formatTemporalOffset(value, [displayFormat], saveFormat) ??
        parseTemporalText(value, displayFormat)?.format(saveFormat));
    if (value && saved === undefined) {
      draft.value = value;
      return;
    }
    discard();
    options.onChange(saved);
  }

  return {
    draft,
    inputOverride: computed(() => text.draftText.value ?? draft.value ?? formattedOffset.value),
    error,
    change,
    discard,
    inputValue: computed(() => text.draftText.value ?? text.display.value),
    inputEvents: text.events,
  };
}
