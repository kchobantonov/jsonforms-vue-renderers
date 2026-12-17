import type { JsonSchema } from '@jsonforms/core';
import type { editor, languages } from 'monaco-editor';
import { effectScope, nextTick, ref } from 'vue';
import { useMonacoJsonSchema } from '../src/util/monacoJsonSchema';
import { describe, expect, it, vi } from 'vitest';
import {
  fromMonacoEditorValue,
  monacoControlTester,
  resolveMonacoInteraction,
  resolveMonacoLanguage,
  resolveMonacoOptions,
  resolveMonacoRowCount,
  runMonacoInitActions,
  toMonacoEditorValue,
} from '../src/renderers/monaco';

describe('Monaco renderer helpers', () => {
  it('keeps readonly editors focusable and enforces disabled permissions over host options', () => {
    const options = { readOnly: false, domReadOnly: false, tabIndex: 2 };
    expect(resolveMonacoInteraction(true, false, options)).toEqual({
      readOnly: true,
      domReadOnly: true,
      tabIndex: -1,
    });
    expect(resolveMonacoInteraction(false, true, options)).toEqual({
      readOnly: true,
      domReadOnly: false,
      tabIndex: 2,
    });
    expect(resolveMonacoInteraction(false, false, { ...options, domReadOnly: true })).toEqual({
      readOnly: false,
      domReadOnly: true,
      tabIndex: 2,
    });
    expect(resolveMonacoInteraction(false, false, { readOnly: true }).readOnly).toBe(true);
    expect(resolveMonacoInteraction(false, false)).toEqual({
      readOnly: false,
      domReadOnly: false,
      tabIndex: 0,
    });
  });

  it('prefers a usable data-driven language, then a fixed language, then plaintext', () => {
    expect(resolveMonacoLanguage({ language: 'typescript' }, {})).toBe('typescript');
    const options = { language: 'typescript', ':language': 'editor.language' };
    expect(resolveMonacoLanguage(options, { editor: { language: 'json' } })).toBe('json');
    expect(resolveMonacoLanguage(options, { editor: { language: 2 } })).toBe('typescript');
    expect(resolveMonacoLanguage(options, { editor: { language: ' ' } })).toBe('typescript');
    expect(resolveMonacoLanguage({ ':language': 'editor.language' }, {})).toBe('plaintext');
    expect(resolveMonacoLanguage(undefined, {})).toBe('plaintext');
  });

  it('converts JSON without committing invalid content', () => {
    expect(toMonacoEditorValue({ enabled: true }, 'json', true)).toBe('{\n  "enabled": true\n}');
    expect(toMonacoEditorValue(null, 'json', true)).toBe('null');
    expect(toMonacoEditorValue(undefined, 'json', true)).toBe('');
    expect(fromMonacoEditorValue('null', 'json', true)).toEqual({ valid: true, value: null });
    expect(fromMonacoEditorValue('{"enabled":false}', 'json', true)).toEqual({
      valid: true,
      value: { enabled: false },
    });
    expect(fromMonacoEditorValue('{', 'json', true).valid).toBe(false);
    expect(fromMonacoEditorValue('', 'json', true).valid).toBe(false);
  });

  it('reads renderer-neutral Monaco options', () => {
    expect(resolveMonacoOptions({ monaco: { rows: 12 } })).toEqual({
      rows: 12,
    });
    expect(resolveMonacoOptions(undefined)).toEqual({});
  });

  it('measures fixed height independently and clamps auto-grow to positive whole rows', () => {
    expect(resolveMonacoRowCount({ rows: 2, minRows: 4, maxRows: 5 }, 20)).toBe(2);
    const options = { autoGrow: true, minRows: 2, maxRows: 5 };
    expect(resolveMonacoRowCount(options, 1)).toBe(2);
    expect(resolveMonacoRowCount(options, 4)).toBe(4);
    expect(resolveMonacoRowCount(options, 8)).toBe(5);
    expect(resolveMonacoRowCount({ ...options, minRows: 1.5, maxRows: 0 }, 1)).toBe(3);
    expect(resolveMonacoRowCount({ ...options, minRows: 6 }, 8)).toBe(6);
  });

  it.each(['model edit', 'read-only transition', 'disabled transition'])(
    'abandons a pending initialization action after a %s',
    async (reason) => {
      vi.useFakeTimers();
      try {
        let version = 1;
        let ready = false;
        const options = { readOnly: false, domReadOnly: false };
        let configurationChanged: () => void = () => undefined;
        const dispose = vi.fn();
        const model = { getVersionId: () => version, getLanguageId: () => 'json' };
        const run = vi.fn();
        const instance = {
          getModel: () => model,
          getAction: () => ({ isSupported: () => ready, run }),
          getRawOptions: () => options,
          onDidChangeConfiguration(listener: () => void) {
            configurationChanged = listener;
            return { dispose };
          },
        } as unknown as editor.IStandaloneCodeEditor;

        const pending = runMonacoInitActions(
          instance,
          ['editor.action.formatDocument'],
          () => false,
        );
        if (reason === 'model edit') version += 1;
        else {
          const permission = reason === 'read-only transition' ? 'readOnly' : 'domReadOnly';
          options[permission] = true;
          configurationChanged();
          options[permission] = false;
          configurationChanged();
        }
        ready = true;
        await vi.advanceTimersByTimeAsync(25);
        await pending;

        expect(run).not.toHaveBeenCalled();
        expect(dispose).toHaveBeenCalledOnce();
      } finally {
        vi.useRealTimers();
      }
    },
  );
});

it('dispatches explicit code profiles for strings without a language', () => {
  const scope = { type: 'Control', scope: '#', options: { format: 'code' } };
  const schema: JsonSchema = { type: 'string', format: 'email' };
  const context = { rootSchema: schema, config: {} };
  expect(monacoControlTester(scope, schema, context)).toBe(3);
  expect(monacoControlTester({ ...scope, options: {} }, schema, context)).toBe(-1);
  expect(monacoControlTester(scope, { type: 'number' }, context)).toBe(-1);
});

it('selects whole-value editing only for mixed controls with effective code layout', () => {
  const scope = { type: 'Control', scope: '#/properties/value' };
  const schema: JsonSchema = {
    type: 'object',
    properties: { value: { type: ['object', 'null'] } },
  };
  const context = {
    rootSchema: schema,
    config: { jsonformsExtended: { mixed: { structuredLayout: 'code' } } },
  };
  expect(monacoControlTester(scope, schema, context)).toBeGreaterThan(21);
  expect(
    monacoControlTester({ ...scope, options: { structuredLayout: 'tree' } }, schema, context),
  ).toBe(-1);
  expect(monacoControlTester({ ...scope, scope: '#' }, { type: 'string' }, context)).toBe(-1);
});

it('updates and disposes each Monaco schema association independently', async () => {
  const host = { uri: 'host://schema', schema: { type: 'number' } };
  const defaults = {
    diagnosticsOptions: { validate: true, schemas: [host] } as languages.json.DiagnosticsOptions,
    setDiagnosticsOptions(options: languages.json.DiagnosticsOptions) {
      this.diagnosticsOptions = options;
    },
  };
  const first = effectScope();
  const second = effectScope();
  const firstEditor = ref<{ schema: JsonSchema; pending: boolean }>({
    schema: { type: 'string' },
    pending: false,
  });
  first.run(() =>
    useMonacoJsonSchema(
      () => defaults,
      ref('inmemory://first.json'),
      () => firstEditor.value.schema,
    ),
  );
  second.run(() =>
    useMonacoJsonSchema(
      () => defaults,
      ref('inmemory://second.json'),
      () => ({ type: 'boolean' }),
    ),
  );
  expect(defaults.diagnosticsOptions.schemas?.map(({ uri }) => uri)).toEqual([
    host.uri,
    'inmemory://first.json.form-schema.json',
    'inmemory://second.json.form-schema.json',
  ]);
  const associations = defaults.diagnosticsOptions;
  firstEditor.value = { ...firstEditor.value, pending: true };
  await nextTick();
  expect(defaults.diagnosticsOptions).toBe(associations);

  firstEditor.value.schema = { type: 'object' };
  await nextTick();
  expect(
    defaults.diagnosticsOptions.schemas?.find(
      ({ fileMatch }) => fileMatch?.[0] === 'inmemory://first.json',
    )?.schema,
  ).toEqual({ type: 'object' });
  first.stop();
  expect(defaults.diagnosticsOptions.schemas?.map(({ uri }) => uri)).toEqual([
    host.uri,
    'inmemory://second.json.form-schema.json',
  ]);
  second.stop();
  expect(defaults.diagnosticsOptions.schemas).toEqual([host]);
});
