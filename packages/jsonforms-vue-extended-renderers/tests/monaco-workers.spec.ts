// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { ensureMonacoWorkers } from '../src/monaco/workers';

const workers = vi.hoisted(() => ({
  css: vi.fn(),
  editor: vi.fn(),
  html: vi.fn(),
  json: vi.fn(),
  ts: vi.fn(),
}));
vi.mock('monaco-editor/esm/vs/language/css/css.worker?worker', () => ({ default: workers.css }));
vi.mock('monaco-editor/esm/vs/editor/editor.worker?worker', () => ({ default: workers.editor }));
vi.mock('monaco-editor/esm/vs/language/html/html.worker?worker', () => ({ default: workers.html }));
vi.mock('monaco-editor/esm/vs/language/json/json.worker?worker', () => ({ default: workers.json }));
vi.mock('monaco-editor/esm/vs/language/typescript/ts.worker?worker', () => ({
  default: workers.ts,
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  ['json', 'json'],
  ['css', 'css'],
  ['less', 'css'],
  ['scss', 'css'],
  ['html', 'html'],
  ['handlebars', 'html'],
  ['razor', 'html'],
  ['typescript', 'ts'],
  ['javascript', 'ts'],
  ['editorWorkerService', 'editor'],
  ['constructor', 'editor'],
] as const)('routes the %s label to the %s worker', (label, expected) => {
  vi.stubGlobal('MonacoEnvironment', { globalAPI: false });
  expect(ensureMonacoWorkers()).toBe(true);
  expect(self.MonacoEnvironment?.globalAPI).toBe(false);
  self.MonacoEnvironment?.getWorker?.('module', label);
  expect(workers[expected]).toHaveBeenCalledOnce();
  expect(ensureMonacoWorkers()).toBe(false);
});

it.each(['getWorker', 'getWorkerUrl'])(
  'keeps the host’s %s hook and environment intact',
  (hook) => {
    const environment = { [hook]: vi.fn(), globalAPI: false };
    vi.stubGlobal('MonacoEnvironment', environment);
    expect(ensureMonacoWorkers()).toBe(false);
    expect(self.MonacoEnvironment).toBe(environment);
  },
);
