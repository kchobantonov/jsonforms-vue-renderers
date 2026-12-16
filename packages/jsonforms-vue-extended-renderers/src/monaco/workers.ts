import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

const languageWorkers = new Map([
  ['json', jsonWorker],
  ['css', cssWorker],
  ['scss', cssWorker],
  ['less', cssWorker],
  ['html', htmlWorker],
  ['handlebars', htmlWorker],
  ['razor', htmlWorker],
  ['typescript', tsWorker],
  ['javascript', tsWorker],
]);

export function ensureMonacoWorkers() {
  if (typeof self === 'undefined') return false;
  const environment = self.MonacoEnvironment;
  if (
    typeof environment?.getWorker === 'function' ||
    typeof environment?.getWorkerUrl === 'function'
  )
    return false;
  self.MonacoEnvironment = {
    ...environment,
    getWorker(_moduleId, label) {
      const Worker = languageWorkers.get(label) ?? editorWorker;
      return new Worker();
    },
  };
  return true;
}
