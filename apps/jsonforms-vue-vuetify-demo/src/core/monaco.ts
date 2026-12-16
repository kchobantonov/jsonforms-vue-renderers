import * as monaco from 'monaco-editor';
import { ensureMonacoWorkers } from '@chobantonov/jsonforms-vue-extended-renderers';

import 'monaco-editor/min/vs/editor/editor.main.css';

if (ensureMonacoWorkers()) {
  monaco.languages.typescript.typescriptDefaults.setEagerModelSync(true);
}

export default monaco;
export type MonacoApi = typeof monaco;
