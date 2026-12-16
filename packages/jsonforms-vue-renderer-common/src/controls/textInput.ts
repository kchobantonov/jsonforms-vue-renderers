import { computed, shallowRef, watch, type Ref } from 'vue';
import type { JsonSchema } from '@jsonforms/core';
import type { Ajv } from 'ajv';
import { usePendingEdits } from '../interaction/pendingEdits';
import { schemaConjunction } from '../objects/schemaConjunction';
import type { createMaskFormat } from './maskFormat';

type TextEditTarget = {
  data?: unknown;
  display?: string;
  path: string;
  schema: { maxLength?: number };
  enabled: boolean;
  readonly: boolean;
  visible?: boolean;
};
type TextOptions = { restrict?: boolean; trim?: boolean };
type TextElement = HTMLInputElement | HTMLTextAreaElement;
type Snapshot = {
  text: string;
  start: number | null;
  end: number | null;
  direction: TextElement['selectionDirection'];
};

export function maximumStringLength(schema: JsonSchema, root: JsonSchema, validator?: Ajv) {
  const { fragments } = schemaConjunction(schema, root, validator);
  const limit = Math.min(Infinity, ...fragments.map((part) => part.maxLength ?? Infinity));
  return Number.isFinite(limit) ? limit : undefined;
}

function textElement(event: Event): TextElement | undefined {
  const element = event.target;
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return element;
}

function snapshot(input: TextElement): Snapshot {
  return {
    text: input.value,
    start: input.selectionStart,
    end: input.selectionEnd,
    direction: input.selectionDirection,
  };
}

function restore(input: TextElement, before: Snapshot) {
  if (input.value !== before.text) input.value = before.text;
  if (before.start !== null && before.end !== null) {
    input.setSelectionRange(before.start, before.end, before.direction ?? undefined);
  }
}

function textLength(text: string, options: TextOptions) {
  return Array.from(options.trim ? text.trim() : text).length;
}

export type TextFormat = Pick<
  NonNullable<ReturnType<typeof createMaskFormat>>,
  'stored' | 'display' | 'edit'
>;

function allowsEdit(
  input: TextElement,
  previous: Snapshot,
  options: TextOptions,
  max?: number,
  format?: TextFormat,
) {
  // Some widgets forward the same native event to both their root and input.
  if (!options.restrict || max === undefined || input.value === previous.text) return true;
  const length = textLength(format?.stored(input.value) ?? input.value, options);
  const stored = format?.stored(previous.text) ?? previous.text;
  const before = format?.display(stored) === previous.text ? stored : previous.text;
  return length <= max || length < textLength(before, options);
}

/** Apply completed-edit restrictions before a native widget emits a model update. */
export function useTextInput(
  target: Readonly<Ref<TextEditTarget>>,
  options: Readonly<Ref<TextOptions>>,
  flush: () => void,
  commit: (value: string, displayedValue: string) => void,
  format?: Readonly<Ref<TextFormat | undefined>>,
  pending?: Readonly<Ref<unknown>>,
  nativeComposition = false,
) {
  const composition = shallowRef<{
    input: TextElement;
    before: Snapshot;
    text: string;
    valid: boolean;
  }>();
  let accepted = new WeakMap<TextElement, Snapshot>();
  const handled = new WeakSet<Event>();
  const display = computed(() => {
    if (target.value.display !== undefined) return target.value.display;
    const value = target.value.data;
    return typeof value === 'string' ? (format?.value?.display(value) ?? value) : '';
  });
  const writeText = (value: string) => commit(format?.value?.stored(value) ?? value, value);
  const commitText = (value: string) => {
    if (!composition.value) writeText(value);
  };

  function cancel() {
    const current = composition.value;
    if (!current?.valid) return;
    restore(current.input, current.before);
    composition.value = { ...current, valid: false };
  }

  function clearText(input?: TextElement | null) {
    const { enabled, readonly, visible } = target.value;
    if (!enabled || readonly || visible === false) return;
    cancel();
    input?.focus();
    writeText('');
    flush();
  }

  usePendingEdits().register({ cancel, isBlocked: () => !!composition.value?.valid });
  if (format) watch(format, cancel, { flush: 'sync' });
  watch(
    target,
    (current, previous) => {
      const replaced = current.path !== previous.path || !Object.is(current.data, previous.data);
      if (replaced) accepted = new WeakMap();
      if (replaced || !current.enabled || current.readonly || current.visible === false) cancel();
    },
    { flush: 'sync' },
  );

  function remember(event: Event) {
    const input = textElement(event);
    if (input && !composition.value) accepted.set(input, snapshot(input));
  }

  function trackComposition(input: TextElement) {
    const composing = composition.value;
    if (composing?.input !== input) return false;
    if (composing.valid && composing.text !== input.value) {
      composition.value = { ...composing, text: input.value };
    }
    return true;
  }

  function onInput(event: Event) {
    const input = textElement(event);
    if (!input || handled.has(event)) return;
    handled.add(event);
    if (handleComposingInput(input, event as InputEvent)) return;
    const before = accepted.get(input) ?? {
      text: display.value,
      start: null,
      end: null,
      direction: null,
    };
    if (!finishEdit(input, before, (event as InputEvent).inputType)) {
      event.stopImmediatePropagation();
    }
  }

  function handleComposingInput(input: TextElement, event: InputEvent) {
    if (!trackComposition(input) && !event.isComposing) return false;
    // Allow a composing widget to redraw its draft without committing it.
    if (!nativeComposition || !composition.value?.valid) event.stopImmediatePropagation();
    return true;
  }

  function finishEdit(input: TextElement, before: Snapshot, inputType?: string) {
    const activeFormat = format?.value;
    if (activeFormat) {
      const { text, caret } = activeFormat.edit(input.value, input.selectionStart, inputType);
      if (text !== input.value) restore(input, { text, start: caret, end: caret, direction: null });
    }
    if (!allowsEdit(input, before, options.value, target.value.schema.maxLength, activeFormat)) {
      restore(input, before);
      return false;
    }
    accepted.set(input, snapshot(input));
    return true;
  }

  const draftText = computed(() => (composition.value?.valid ? composition.value.text : undefined));
  const value = computed(() => {
    const pendingText = pending?.value;
    return draftText.value ?? (typeof pendingText === 'string' ? pendingText : display.value);
  });
  return {
    draftText,
    value,
    cancelComposition: cancel,
    discardComposition() {
      cancel();
      composition.value = undefined;
      accepted = new WeakMap();
    },
    clearText,
    display,
    commitText,
    events: {
      onFocusCapture: remember,
      onBeforeinputCapture: remember,
      onInputCapture: onInput,
      onCompositionstartCapture(event: CompositionEvent) {
        const input = textElement(event);
        if (!input) return;
        flush();
        composition.value = { input, before: snapshot(input), text: input.value, valid: true };
      },
      onCompositionendCapture(event: CompositionEvent) {
        const current = composition.value;
        if (!current || textElement(event) !== current.input) return;
        composition.value = undefined;
        if (!current.valid) {
          current.input.value = display.value;
          return;
        }
        if (finishEdit(current.input, current.before)) {
          commitText(current.input.value);
          flush();
        }
      },
    },
  };
}
