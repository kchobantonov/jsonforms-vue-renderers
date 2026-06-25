import type * as monaco from 'monaco-editor';

import type { VFieldProps, VInputProps } from '../common';

export interface MonacoEditorProps extends VInputProps, VFieldProps {
  autoGrow?: boolean;
  autofocus?: boolean;
  counter: boolean | number | string;
  counterValue?: (value: any) => number;
  prefix?: string;
  placeholder?: string;
  persistentPlaceholder?: boolean;
  persistentCounter?: boolean;
  noResize?: boolean;
  rows?: number | string;
  maxRows?: number | string;
  suffix?: string;
  modelValue: string | monaco.editor.ITextModel | null;
  language?: string;
  options?: Record<string, any>;
  initActions?: string[];
  useGlobalTheme?: boolean;
}
