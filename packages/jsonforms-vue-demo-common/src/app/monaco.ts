import * as monaco from 'monaco-editor';
import { ensureMonacoWorkers } from '@chobantonov/jsonforms-vue-extended-renderers';

ensureMonacoWorkers();

export default monaco;
export type MonacoApi = typeof monaco;
export type MonacoTextModel = monaco.editor.ITextModel;
