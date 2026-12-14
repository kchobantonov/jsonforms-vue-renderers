// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { createMonacoPalette, monacoBaseColors } from '../src/util/monacoPalette';

const color = (hex: string, luminance: number) => ({
  toString: () => hex,
  getRelativeLuminance: () => luminance,
});

it('scopes Monaco colors to one editor and releases the token listener on disposal', () => {
  let colorMap = [undefined, color('#111111', 0.005), color('#ffffff', 1), color('#007070', 0.16)];
  const updates = new Set<(event: { changedColorMap: boolean }) => void>();
  const registry = {
    getColorMap: () => colorMap,
    onDidChange(listener: (event: { changedColorMap: boolean }) => void) {
      updates.add(listener);
      return { dispose: () => updates.delete(listener) };
    },
  };
  const hostEditor = document.createElement('div');
  const embedded = document.createElement('div');
  hostEditor.style.setProperty('--vscode-editor-background', '#123456');
  const palette = createMonacoPalette(embedded, registry);
  const styles = embedded.querySelector('style')!;

  palette.update(monacoBaseColors(true), true);
  expect(embedded.style.getPropertyValue('--vscode-editor-background')).toBe('#1e1e1e');
  expect(hostEditor.style.getPropertyValue('--vscode-editor-background')).toBe('#123456');
  expect(styles.textContent).toContain(
    `[data-jsonforms-monaco-palette="${embedded.dataset.jsonformsMonacoPalette}"]`,
  );
  expect(styles.textContent).toContain('color-mix(in srgb, #007070');

  colorMap = [undefined, color('#eeeeee', 0.85), color('#222222', 0.02), color('#22eeee', 0.62)];
  updates.forEach((listener) => listener({ changedColorMap: true }));
  expect(styles.textContent).not.toContain('color-mix');

  embedded.style.width = '100px';
  palette.dispose();
  expect(updates.size).toBe(0);
  expect(embedded.querySelector('style')).toBeNull();
  expect(embedded.dataset.jsonformsMonacoPalette).toBeUndefined();
  expect(embedded.style.getPropertyValue('--vscode-editor-background')).toBe('');
  expect(embedded.style.width).toBe('100px');
});
