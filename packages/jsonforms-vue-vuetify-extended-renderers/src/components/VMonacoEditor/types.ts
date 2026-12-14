import type { JsonSchema } from '@jsonforms/core';
import type * as monaco from 'monaco-editor';
import type { MonacoDiagnosticsTarget } from '@chobantonov/jsonforms-vue-extended-renderers';

import type { VFieldProps, VInputProps } from '../common';

export interface MonacoEditorProps extends VInputProps, VFieldProps {
  autoGrow?: boolean;
  autofocus?: boolean;
  counter?: boolean | number | string;
  counterValue?: (value: any) => number;
  prefix?: string;
  placeholder?: string;
  persistentPlaceholder?: boolean;
  persistentCounter?: boolean;
  noResize?: boolean;
  rows?: number | string;
  minRows?: number;
  maxRows?: number | string;
  suffix?: string;
  jsonSchema?: JsonSchema;
  diagnosticsTarget?: MonacoDiagnosticsTarget;
  modelValue: string | monaco.editor.ITextModel | null;
  language?: string;
  options?: Record<string, any>;
  initActions?: string[];
  useGlobalTheme?: boolean;
}
