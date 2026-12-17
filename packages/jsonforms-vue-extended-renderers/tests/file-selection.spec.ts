// @vitest-environment jsdom
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import { defaultJsonFormsI18nState, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { defineComponent, h, provide, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileControlTester } from '../src/core/fileSchema';
import { isBase64FileControl } from '../src/core/types';
import { signatureControlTester } from '../src/signature/signatureTester';
import { getEncodedFileNames, useFileSelection } from '../src/util/useFileSelection';
import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';

class ControlledReader {
  static reads: ControlledReader[] = [];
  result: string | null = null;
  onload?: () => void;
  onerror?: () => void;
  onabort?: () => void;
  onprogress?: (event: { lengthComputable: boolean; loaded: number; total: number }) => void;
  abort = vi.fn();
  readAsDataURL() {
    ControlledReader.reads.push(this);
  }
  finish(result: string) {
    this.result = result;
    this.onload?.();
  }
}

it('uses only decoded attachment names for search', () => {
  expect(
    getEncodedFileNames([
      'data:image/png;filename=first%20scan.png;base64,YQ==',
      'data:image/png;base64,Yg==',
      'data:image/png;filename=%Z;base64,Yw==',
      'data:image/png;filename=second.png;base64,ZA==',
    ]),
  ).toBe('first scan.png second.png');
  expect(getEncodedFileNames('YQ==')).toBe('');
});

it.each([
  ['byte', { format: 'byte' }],
  ['binary', { format: 'binary' }],
  ['Base64', { contentEncoding: 'base64' }],
] as const)('keeps %s file storage when signature is requested', (_name, storage) => {
  const schema = {
    type: 'object',
    properties: { signature: { $ref: '#/definitions/image' } },
    definitions: { image: { type: 'string', contentMediaType: 'image/png', ...storage } },
  } satisfies JsonSchema;
  const ui: ControlElement = {
    type: 'Control',
    scope: '#/properties/signature',
    options: { format: 'signature' },
  };
  const context = { rootSchema: schema, config: {} };
  expect(signatureControlTester(ui, schema, context)).toBe(-1);
  expect(fileControlTester(ui, schema, context)).toBeGreaterThan(0);
});

describe('single-file selection', () => {
  const unmounts: (() => void)[] = [];
  beforeEach(() => {
    ControlledReader.reads = [];
    vi.stubGlobal('FileReader', ControlledReader);
  });
  afterEach(() => {
    unmounts.splice(0).forEach((unmount) => unmount());
    vi.unstubAllGlobals();
  });

  function setup(format = 'byte', schema?: JsonSchema, initial: unknown = 'existing') {
    const control = ref({
      path: 'attachment',
      data: initial,
      schema: schema ?? { type: 'string' as const, format, contentMediaType: 'image/png' },
      readonly: false,
      enabled: true,
      visible: true,
    });
    const options = ref<{
      clearable?: boolean;
      restrict?: boolean;
      accept?: string;
      formatMaximum?: unknown;
      formatExclusiveMinimum?: unknown;
    }>({});
    const onChange = vi.fn((data: unknown) => {
      control.value = { ...control.value, data };
    });
    let selection!: ReturnType<typeof useFileSelection>;
    let pending!: ReturnType<typeof usePendingEdits>;
    const editor = defineComponent(() => {
      selection = useFileSelection(control, options, onChange);
      pending = usePendingEdits();
      return () => null;
    });
    const host = defineComponent(() => {
      provide('jsonforms', { i18n: defaultJsonFormsI18nState });
      return () => h(editor);
    });
    const view = mount(host);
    unmounts.push(() => view.unmount());
    return { control, options, onChange, selection, pending, dispose: () => unmounts.pop()?.() };
  }

  const logo = () => new File(['logo'], 'logo.png', { type: 'image/png' });
  const dataUrl = 'data:image/png;base64,bG9nbw==';

  it.each([true, false])('stops a read when clearable is %s', async (clearable) => {
    const { selection, pending, control, options, onChange } = setup();
    options.value.clearable = clearable;
    selection.pick(logo());
    const reader = ControlledReader.reads[0];
    const complete = reader.onload;
    expect(await pending.resolve()).toBe(false);
    expect(selection.showClear.value).toBe(false);
    selection.abortAndFocus();
    expect(reader.abort).toHaveBeenCalledOnce();
    reader.result = dataUrl;
    complete?.();
    expect(await pending.resolve()).toBe(true);
    expect(control.value.data).toBe(clearable ? undefined : 'existing');
    expect(onChange.mock.calls).toEqual(clearable ? [[undefined]] : []);
  });

  it('runs file-picker-uri-selection and preserves the data URI', () => {
    const vector = behavior.find(({ id }) => id === 'file-picker-uri-selection') as {
      input: { schema: JsonSchema; uischema: ControlElement };
      expected: { committedValue: string };
    };
    const { schema, uischema } = vector.input;
    const context = { rootSchema: schema, config: {} };
    expect(isBase64FileControl(uischema, schema, context)).toBe(true);
    expect(isBase64FileControl({ ...uischema, options: {} }, schema, context)).toBe(false);
    expect(isBase64FileControl(uischema, { type: 'number' }, context)).toBe(false);
    const { selection, onChange } = setup('uri');
    selection.pick(logo());
    ControlledReader.reads[0].finish(dataUrl);
    expect(onChange).toHaveBeenCalledWith(vector.expected.committedValue);
    expect(schema.format).toBe('uri');
  });

  it.each([
    ['byte', 'bG9nbw=='],
    ['binary', 'data:image/png;filename=logo.png;base64,bG9nbw=='],
  ])('keeps the established %s format', async (format, value) => {
    const { selection, onChange, pending } = setup(format);
    selection.pick(logo());
    expect(await pending.resolve()).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    ControlledReader.reads[0].finish(dataUrl);
    expect(await pending.resolve()).toBe(true);
    expect(onChange.mock.calls).toEqual([[value]]);
    expect(selection.displayName.value).toBe('logo.png');
  });

  it('rejects invalid byte sizes before reading and honors an explicitly empty accept filter', () => {
    const { selection, options, onChange } = setup();
    expect(selection.accept.value).toBe('image/png');
    options.value = { accept: '', formatMaximum: 0 };
    expect(selection.accept.value).toBe('');
    selection.pick(logo());
    expect(ControlledReader.reads).toHaveLength(0);
    expect(selection.feedback.value?.severity).toBe('warning');
    expect(onChange).not.toHaveBeenCalled();
    options.value = { accept: '.png', formatExclusiveMinimum: 4 };
    expect(selection.accept.value).toBe('.png');
    selection.pick(logo());
    expect(ControlledReader.reads).toHaveLength(0);
  });

  it('reports a committed size violation locally when restrict is off', () => {
    const { selection, options, onChange } = setup();
    options.value = { restrict: false, formatMaximum: 0 };
    selection.pick(logo());
    ControlledReader.reads[0].finish(dataUrl);
    expect(onChange).toHaveBeenCalledWith('bG9nbw==');
    expect(selection.feedback.value?.severity).toBe('error');
  });

  it('cancels a replaced read without letting the old completion affect the latest selection', () => {
    const { selection, onChange } = setup();
    selection.pick(logo());
    const first = ControlledReader.reads[0];
    const staleCompletion = first.onload;
    selection.pick(new File(['new'], 'new.png', { type: 'image/png' }));
    expect(first.abort).toHaveBeenCalledOnce();
    first.result = dataUrl;
    staleCompletion?.();
    expect(onChange).not.toHaveBeenCalled();
    expect(selection.reading.value).toBe(true);
    ControlledReader.reads[1].finish('data:image/png;base64,bmV3');
    expect(onChange.mock.calls).toEqual([['bmV3']]);
    expect(selection.displayName.value).toBe('new.png');
  });

  it.each(['clear', 'readonly', 'scope', 'external replacement', 'dispose'])(
    'leaves no stale write after %s',
    async (operation) => {
      const { control, selection, onChange, pending, dispose } = setup();
      selection.pick(logo());
      const reader = ControlledReader.reads[0];
      const complete = reader.onload;
      if (operation === 'clear') selection.clear();
      else if (operation === 'readonly') control.value.readonly = true;
      else if (operation === 'scope') control.value.path = 'newPath';
      else if (operation === 'external replacement') control.value.data = 'external';
      else dispose();
      reader.result = dataUrl;
      complete?.();
      expect(reader.abort).toHaveBeenCalledOnce();
      expect(await pending.resolve()).toBe(true);
      expect(onChange.mock.calls).toEqual(operation === 'clear' ? [[undefined]] : []);
    },
  );

  it('runs file-picker-array-cell-options for homogeneous item references', () => {
    const vector = behavior.find(({ id }) => id === 'file-picker-array-cell-options') as {
      input: { schema: JsonSchema; uischema: ControlElement; acceptedValues: string[] };
    };
    const { schema, uischema, acceptedValues } = vector.input;
    expect(fileControlTester(uischema, schema, { rootSchema: schema, config: {} })).toBe(7);
    expect(
      fileControlTester({ ...uischema, scope: '#/properties/attachment' }, schema, {
        rootSchema: schema,
        config: {},
      }),
    ).toBe(7);
    expect(
      fileControlTester({ ...uischema, options: {} }, schema, { rootSchema: schema, config: {} }),
    ).toBe(-1);
    for (const items of [true, [{ type: 'string' }], { type: 'number' }]) {
      const unsupported = { type: 'array', items } as JsonSchema;
      expect(
        fileControlTester(uischema, unsupported, { rootSchema: unsupported, config: {} }),
      ).toBe(-1);
    }
    const { selection, onChange } = setup('uri', schema, []);
    selection.pick(logo());
    ControlledReader.reads[0].finish(dataUrl);
    expect(onChange).toHaveBeenCalledWith(acceptedValues);
    expect(schema.items).toEqual({ $ref: '#/definitions/image' });
  });

  it('leaves draft 2020-12 positional arrays to the tuple renderer', () => {
    const schema = {
      type: 'array',
      prefixItems: [{ type: 'integer' }],
      items: { $ref: '#/$defs/attachment' },
      $defs: { attachment: { type: 'string', format: 'binary' } },
    } satisfies JsonSchema;
    const context = { rootSchema: schema, config: {} };
    const ui: ControlElement = { type: 'Control', scope: '#' };
    expect(fileControlTester(ui, schema, context)).toBe(-1);
    expect(fileControlTester({ ...ui, options: { format: 'file' } }, schema, context)).toBe(-1);
  });

  it('cancels an accepted batch when the host edits the same array in place', async () => {
    const { control, selection, onChange, pending } = setup(
      'byte',
      { type: 'array', items: { type: 'string', format: 'byte' } },
      ['YQ=='],
    );
    selection.pick([logo(), logo()]);
    ControlledReader.reads[0].finish(dataUrl);
    const pendingRead = ControlledReader.reads[1];
    const staleCompletion = pendingRead.onload;
    (control.value.data as string[])[0] = 'Yg==';
    pendingRead.result = dataUrl;
    staleCompletion?.();
    expect(pendingRead.abort).toHaveBeenCalledOnce();
    expect(await pending.resolve()).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(control.value.data).toEqual(['Yg==']);
  });

  it('cancels when the target changes between single and multiple attachments', async () => {
    const { control, selection, onChange, pending } = setup('byte', undefined, null);
    selection.pick(logo());
    const pendingRead = ControlledReader.reads[0];
    const staleCompletion = pendingRead.onload;
    control.value.schema = { type: 'array', items: { type: 'string', format: 'byte' } };
    pendingRead.result = dataUrl;
    staleCompletion?.();
    expect(pendingRead.abort).toHaveBeenCalledOnce();
    expect(await pending.resolve()).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('appends an entire batch once, in chooser order, with all reads pending until completion', async () => {
    const { selection, onChange, pending } = setup(
      'byte',
      {
        type: 'array',
        items: { type: 'string', format: 'byte' },
      },
      ['existing'],
    );
    selection.pick([logo(), new File(['second'], 'second.png')]);
    ControlledReader.reads[0].onprogress?.({ lengthComputable: true, loaded: 2, total: 4 });
    expect(selection.progress.value).toBe(25);
    ControlledReader.reads[0].finish(dataUrl);
    ControlledReader.reads[1].onprogress?.({ lengthComputable: false, loaded: 3, total: 5 });
    ControlledReader.reads[1].onprogress?.({ lengthComputable: true, loaded: 3, total: 6 });
    expect(selection.progress.value).toBe(75);
    expect(onChange).not.toHaveBeenCalled();
    expect(await pending.resolve()).toBe(false);
    ControlledReader.reads[1].finish('data:image/png;base64,c2Vjb25k');
    expect(onChange.mock.calls).toEqual([[['existing', 'bG9nbw==', 'c2Vjb25k']]]);
    expect(selection.names.value).toEqual(['Attachment 1', 'logo.png', 'second.png']);
    expect(selection.attachmentList.value.names).toEqual(selection.names.value);
    expect(await pending.resolve()).toBe(true);
  });

  it('does not commit a partial batch if a later read fails', () => {
    const { selection, onChange } = setup(
      'byte',
      {
        type: 'array',
        items: { type: 'string', format: 'byte' },
      },
      ['existing'],
    );
    selection.pick([logo(), logo()]);
    ControlledReader.reads[0].finish(dataUrl);
    ControlledReader.reads[1].onerror?.();
    expect(selection.reading.value).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(selection.names.value).toEqual(['Attachment 1']);
  });

  it('applies min and max counts to the batch and allows validation-only count violations', () => {
    const { selection, onChange, options } = setup(
      'byte',
      {
        type: 'array',
        items: { type: 'string', format: 'byte' },
        minItems: 1,
        maxItems: 1,
      },
      ['existing'],
    );
    expect(selection.canClear.value).toBe(false);
    expect(selection.canRemove.value).toBe(false);
    selection.remove(0);
    selection.pick(logo());
    expect(ControlledReader.reads).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
    options.value = { restrict: false };
    selection.pick(logo());
    ControlledReader.reads[0].finish(dataUrl);
    expect(onChange).toHaveBeenLastCalledWith(['existing', 'bG9nbw==']);
    selection.clear();
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('deduplicates by encoded value before checking maxItems, and removes duplicates by position otherwise', () => {
    const { selection, control, onChange } = setup(
      'byte',
      {
        type: 'array',
        items: { type: 'string', format: 'byte' },
        allOf: [{ uniqueItems: true, maxItems: 1 }],
      },
      ['bG9nbw=='],
    );
    selection.pick(logo());
    ControlledReader.reads[0].finish(dataUrl);
    expect(onChange).not.toHaveBeenCalled();
    control.value.schema = { ...control.value.schema, allOf: [], maxItems: 3 };
    selection.pick(logo());
    ControlledReader.reads[1].finish(dataUrl);
    expect(selection.names.value).toEqual(['Attachment 1', 'logo.png']);
    selection.remove(0);
    expect(selection.names.value).toEqual(['logo.png']);
    expect(onChange).toHaveBeenLastCalledWith(['bG9nbw==']);
  });

  it('preserves the committed value after a read error', () => {
    const { selection, control, pending, onChange } = setup();
    selection.pick(logo());
    ControlledReader.reads[0].onerror?.();
    expect(selection.feedback.value).toMatchObject({ severity: 'error' });
    expect(control.value.data).toBe('existing');
    expect(pending.pending.value).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });
});
