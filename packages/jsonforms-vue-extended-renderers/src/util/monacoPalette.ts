type TokenColor = { getRelativeLuminance(): number; toString(): string };

type TokenRegistry = {
  getColorMap(): (TokenColor | undefined)[] | null;
  onDidChange(listener: (event: { changedColorMap: boolean }) => void): { dispose(): void };
};

const instancePrefix = Math.random().toString(36).slice(2);
let nextId = 0;

export function createMonacoPalette(element: HTMLElement, registry: TokenRegistry) {
  const id = `${instancePrefix}-${++nextId}`;
  element.dataset.jsonformsMonacoPalette = id;
  const style = element.ownerDocument.createElement('style');
  element.appendChild(style);
  const selector = `[data-jsonforms-monaco-palette="${id}"] .view-lines`;
  let previous: string[] = [];
  let dark = false;

  function updateTokens() {
    const colors = registry.getColorMap();
    // Monaco token class indices follow its shared color map. Keep that map
    // intact and adjust contrast only inside this editor when its mode differs.
    const sourceDark = (colors?.[2]?.getRelativeLuminance() ?? 1) < 0.25;
    const rules = [`${selector} .mtk1 { color: var(--vscode-editor-foreground); }`];
    if (dark !== sourceDark) {
      colors?.forEach((color, index) => {
        if (!color || index < 3) return;
        rules.push(
          `${selector} .mtk${index} { color: color-mix(in srgb, ${color.toString()} 56%, var(--vscode-editor-foreground)); }`,
        );
      });
    }
    style.textContent = rules.join('\n');
  }

  const tokenChanges = registry.onDidChange(({ changedColorMap }) => {
    if (changedColorMap) updateTokens();
  });

  function clearColors() {
    previous.forEach((key) => element.style.removeProperty(key));
    previous = [];
  }

  return {
    update(colors: Readonly<Record<string, string>>, prefersDark: boolean) {
      clearColors();
      previous = Object.entries(colors).map(([name, color]) => {
        const variable = `--vscode-${name.replace(/\./g, '-')}`;
        element.style.setProperty(variable, color);
        return variable;
      });
      dark = prefersDark;
      updateTokens();
    },
    dispose() {
      tokenChanges.dispose();
      clearColors();
      delete element.dataset.jsonformsMonacoPalette;
      style.remove();
    },
  };
}

export function monacoBaseColors(dark: boolean) {
  return {
    'editor.background': dark ? '#1e1e1e' : '#ffffff',
    'editor.foreground': dark ? '#d4d4d4' : '#242424',
    'editor.lineHighlightBackground': dark ? '#282828' : '#f6f7f8',
    'editor.lineHighlightBorder': 'transparent',
    'editorGutter.background': dark ? '#1e1e1e' : '#ffffff',
    'editorLineNumber.foreground': dark ? '#9a9a9a' : '#646464',
    'editorLineNumber.activeForeground': dark ? '#eeeeee' : '#242424',
    'editorCursor.foreground': dark ? '#e8e8e8' : '#242424',
    'editor.selectionBackground': dark ? '#315372' : '#add6ff',
    'minimap.background': dark ? '#1e1e1e' : '#ffffff',
    'editorWidget.background': dark ? '#252526' : '#f3f3f3',
    'editorSuggestWidget.background': dark ? '#252526' : '#f3f3f3',
    'editorHoverWidget.background': dark ? '#252526' : '#f3f3f3',
  };
}
