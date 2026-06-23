import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';

self.MonacoEnvironment = {
  getWorker(_, label) {
    return label === 'json' ? new jsonWorker() : new editorWorker();
  },
};

export default monaco;
export type MonacoApi = typeof monaco;
