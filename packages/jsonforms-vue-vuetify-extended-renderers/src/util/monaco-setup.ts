import * as monaco from 'monaco-editor';
import { ensureMonacoWorkers } from '@chobantonov/jsonforms-vue-extended-renderers';

if (ensureMonacoWorkers()) {
  monaco.languages.typescript.typescriptDefaults.setEagerModelSync(true);
}
