import {
  and,
  isStringControl,
  optionIs,
  or,
  rankWith,
  Resolve,
  uiTypeIs,
  type RankedTester,
  type JsonSchema,
} from '@jsonforms/core';
import type { editor } from 'monaco-editor';
import { isMixedControl, resolveMixedLayout } from '@chobantonov/jsonforms-vue-renderer-common';

import { isMonacoJsonContent } from '../monaco/jsonContent';

const plainMonacoControlTester = rankWith(
  3,
  and(
    optionIs('format', 'code'),
    or(
      isStringControl,
      and(uiTypeIs('Control'), optionIs('language', 'json'), optionIs('convertJson', true)),
    ),
  ),
);

export const monacoControlTester: RankedTester = (uischema, schema, context) =>
  resolveMixedLayout(uischema, context.config) === 'code' &&
  isMixedControl(uischema, schema, context)
    ? 22
    : plainMonacoControlTester(uischema, schema, context);

export interface MonacoRendererOptions {
  rows?: number;
  minRows?: number;
  maxRows?: number;
  autoGrow?: boolean;
  options?: Record<string, unknown>;
  initActions?: string[];
}

type MonacoInteractionOptions = Pick<
  editor.IEditorOptions,
  'readOnly' | 'domReadOnly' | 'tabIndex'
>;

export function resolveMonacoInteraction(
  disabled: boolean,
  readonly: boolean,
  options: MonacoInteractionOptions = {},
) {
  return {
    readOnly: disabled || readonly || Boolean(options.readOnly),
    domReadOnly: disabled || Boolean(options.domReadOnly),
    tabIndex: disabled ? -1 : (options.tabIndex ?? 0),
  };
}

export function setMonacoValuePreservingView(
  instance: editor.IStandaloneCodeEditor,
  value: string,
) {
  const view = instance.saveViewState();
  instance.setValue(value);
  if (view) instance.restoreViewState(view);
}

function positiveRows(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

export function resolveMonacoRowCount(options: MonacoRendererOptions, lineCount: number): number {
  if (!options.autoGrow) return positiveRows(options.rows, 8);
  const minimum = positiveRows(options.minRows, 3);
  const maximum = Math.max(minimum, positiveRows(options.maxRows, 20));
  return Math.min(maximum, Math.max(minimum, lineCount));
}

export function observeMonacoRowMetrics(
  instance: editor.IStandaloneCodeEditor,
  { lineHeight, padding }: typeof editor.EditorOption,
  onChange: (metrics: { lineHeight: number; verticalPadding: number }) => void,
) {
  const update = () => {
    const { top, bottom } = instance.getOption(padding);
    onChange({ lineHeight: instance.getOption(lineHeight), verticalPadding: top + bottom });
  };
  update();
  return instance.onDidChangeConfiguration((event) => {
    if (event.hasChanged(lineHeight) || event.hasChanged(padding)) update();
  });
}

async function waitForMonacoAction(action: editor.IEditorAction, targetChanged: () => boolean) {
  // Language services can register their providers after the editor mounts.
  const deadline = Date.now() + 2000;
  while (!targetChanged() && !action.isSupported() && Date.now() < deadline) {
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
  }
  return !targetChanged() && action.isSupported();
}

export async function runMonacoInitActions(
  editor: editor.IStandaloneCodeEditor,
  actions: readonly string[],
  disposed: () => boolean,
): Promise<void> {
  const model = editor.getModel();
  if (!model) return;
  const language = model.getLanguageId();
  let version = model.getVersionId();
  const { readOnly = false, domReadOnly = false } = editor.getRawOptions();
  let permissionsChanged = false;
  const permissionListener = editor.onDidChangeConfiguration(() => {
    const { readOnly: nextReadOnly = false, domReadOnly: nextDomReadOnly = false } =
      editor.getRawOptions();
    if (readOnly !== nextReadOnly || domReadOnly !== nextDomReadOnly) {
      permissionsChanged = true;
    }
  });
  const stale = () =>
    disposed() ||
    permissionsChanged ||
    editor.getModel() !== model ||
    model.getLanguageId() !== language;
  const targetChanged = () => stale() || model.getVersionId() !== version;

  try {
    for (const id of actions) {
      if (targetChanged()) return;
      const action = editor.getAction(id);
      if (!action || !(await waitForMonacoAction(action, targetChanged)) || targetChanged())
        continue;
      await action.run();
      if (stale()) return;
      version = model.getVersionId();
    }
  } finally {
    permissionListener.dispose();
  }
}

const languageName = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value : undefined;

export const resolveMonacoLanguage = (
  options: Record<string, unknown> = {},
  rootData: unknown,
  schema?: JsonSchema,
): string => {
  const { ':language': path, language, format } = options;
  const dynamic = typeof path === 'string' ? Resolve.data(rootData, path) : undefined;
  const canInfer = format === 'code' && path === undefined && language === undefined;
  return (
    languageName(dynamic) ??
    languageName(language) ??
    (canInfer && isMonacoJsonContent(schema) ? 'json' : 'plaintext')
  );
};

export const toMonacoEditorValue = (
  value: unknown,
  language: string,
  convertJson: boolean,
): string => {
  if (language === 'json' && convertJson) {
    return value === undefined ? '' : JSON.stringify(value, null, 2);
  }
  return value == null ? '' : typeof value === 'string' ? value : String(value);
};

export const fromMonacoEditorValue = (
  value: string,
  language: string,
  convertJson: boolean,
): { valid: boolean; value: unknown } => {
  if (language === 'json' && convertJson) {
    try {
      return { valid: true, value: JSON.parse(value) };
    } catch {
      return { valid: false, value };
    }
  }
  return { valid: true, value: value || undefined };
};

export const resolveMonacoOptions = (
  options: Record<string, any> | undefined,
): MonacoRendererOptions => options?.monaco ?? {};
