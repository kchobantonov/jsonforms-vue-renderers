import assert from 'node:assert/strict';
import { mountTemplateForm } from './template-composition.mjs';
import { replaceJson } from './mixed-json.mjs';

const palettes = {
  icons: { defaultSet: 'mdi', aliases: { calendar: 'mdi-calendar-month' } },
  theme: {
    defaultTheme: 'berry',
    themes: {
      berry: {
        dark: false,
        colors: { surface: '#fcf2eb', 'surface-light': '#ffdddd', primary: '#9a3371' },
      },
      berryDark: {
        dark: true,
        colors: { surface: '#242735', 'surface-light': '#393e50', primary: '#febae5' },
      },
    },
  },
};

export async function waitForMonacoSurface(editor, color) {
  const surface = await editor.locator('.monaco-editor-background').first().elementHandle();
  try {
    await editor
      .page()
      .waitForFunction(({ element, rgb }) => getComputedStyle(element).backgroundColor === rgb, {
        element: surface,
        rgb: color,
      });
  } finally {
    await surface.dispose();
  }
}

export async function testMonacoThemes(page, tag) {
  const vuetify = tag.endsWith('vuetify');
  const contents = "const answer = 'individual editor';";
  const props = {
    schema: { type: 'object', properties: { code: { type: 'string' } } },
    uischema: {
      type: 'Control',
      scope: '#/properties/code',
      label: false,
      options: { format: 'code', language: 'javascript' },
    },
    data: { code: contents },
    translations: { fr: { 'editor.ariaLabel': 'Éditeur de code' } },
    ...(vuetify ? { vuetifyOptions: palettes } : {}),
  };
  const first = await mountTemplateForm(page, tag, { ...props, mode: 'light' });
  await first.evaluate((el) => {
    el.dataset.paletteProbe = 'first';
  });
  const second = await mountTemplateForm(page, tag, { ...props, mode: 'dark' });
  await second.evaluate((el) => {
    el.dataset.paletteProbe = 'second';
  });
  const light = vuetify ? 'rgb(252, 242, 235)' : 'rgb(255, 255, 255)';
  const dark = vuetify ? 'rgb(36, 39, 53)' : 'rgb(30, 30, 30)';
  const firstEditor = page
    .locator(`${tag}[data-palette-probe="first"]`)
    .locator('.monaco-editor')
    .first();
  const secondEditor = page
    .locator(`${tag}[data-palette-probe="second"]`)
    .locator('.monaco-editor')
    .first();
  await waitForMonacoSurface(firstEditor, light);
  await waitForMonacoSurface(secondEditor, dark);
  if (vuetify) {
    const gutterColor = (editor) =>
      editor
        .locator('.margin')
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(await gutterColor(firstEditor), 'rgb(255, 221, 221)');
    assert.equal(await gutterColor(secondEditor), 'rgb(57, 62, 80)');
  }
  const instance = await firstEditor.getAttribute('data-jsonforms-monaco-palette');
  assert.ok(instance);
  const keyword = firstEditor.locator('.view-lines span').getByText('const', { exact: true });
  await keyword.waitFor();
  const lightToken = await keyword.evaluate((el) => getComputedStyle(el).color);

  const firstInput = firstEditor.locator('textarea.inputarea');
  await firstInput.focus();
  const firstForm = page.locator(`${tag}[data-palette-probe="first"]`);
  if (vuetify)
    assert.deepEqual(
      await firstForm.evaluate((el) => el.vuetifyOptions.icons.aliases),
      palettes.icons.aliases,
    );
  await firstForm.evaluate((el) => {
    el.mode = 'dark';
  });
  await waitForMonacoSurface(firstEditor, dark);
  assert.notEqual(await keyword.evaluate((el) => getComputedStyle(el).color), lightToken);
  await page.locator(`${tag}[data-palette-probe="second"]`).evaluate((el) => {
    el.mode = 'light';
  });
  await waitForMonacoSurface(secondEditor, light);
  await waitForMonacoSurface(firstEditor, dark);
  assert.equal(await firstEditor.getAttribute('data-jsonforms-monaco-palette'), instance);
  assert.ok(await firstInput.evaluate((input) => input.getRootNode().activeElement === input));
  assert.equal(
    (await firstEditor.locator('.view-lines').textContent()).replace(/\u00a0/g, ' '),
    contents,
  );

  if (vuetify) {
    await page.emulateMedia({ colorScheme: 'light' });
    await firstForm.evaluate((el) => {
      el.mode = undefined;
      el.setAttribute(
        'vuetify-options',
        JSON.stringify({
          'color-schema': 'dark',
          locale: { locale: 'fr' },
          theme: {
            defaultTheme: 'charcoal',
            themes: { charcoal: { dark: true, colors: { surface: '#303c43' } } },
          },
        }),
      );
    });
    await waitForMonacoSurface(firstEditor, 'rgb(48, 60, 67)');
    await firstForm.getByRole('textbox', { name: 'Éditeur de code' }).waitFor();
    assert.ok(await firstInput.evaluate((input) => input.getRootNode().activeElement === input));
    assert.equal(await firstEditor.getAttribute('data-jsonforms-monaco-palette'), instance);
    await waitForMonacoSurface(secondEditor, light);

    await firstForm.evaluate((el) => el.setAttribute('mode', 'system'));
    await waitForMonacoSurface(firstEditor, 'rgb(255, 255, 255)');
    await page.emulateMedia({ colorScheme: 'dark' });
    await waitForMonacoSurface(firstEditor, 'rgb(48, 60, 67)');
    await firstForm.evaluate((el) => el.setAttribute('dark', 'false'));
    await waitForMonacoSurface(firstEditor, 'rgb(255, 255, 255)');
    await firstForm.evaluate((el) => el.removeAttribute('dark'));
    await waitForMonacoSurface(firstEditor, 'rgb(48, 60, 67)');

    await firstForm.evaluate((el) => {
      const options = JSON.parse(el.getAttribute('vuetify-options'));
      options.theme.themes.charcoal.colors.surface = '#2b3545';
      el.vuetifyOptions = options;
      el.locale = 'en';
    });
    await waitForMonacoSurface(firstEditor, 'rgb(43, 53, 69)');
    await firstForm.getByRole('textbox', { name: 'Code editor' }).waitFor();

    await firstForm.evaluate((el) => {
      el.vuetifyOptions = {
        ...el.vuetifyOptions,
        theme: { ...el.vuetifyOptions.theme, defaultTheme: 'missing-theme' },
      };
    });
    await waitForMonacoSurface(firstEditor, 'rgb(30, 30, 30)');
    assert.equal(
      await firstForm.evaluate((el) => el.vuetifyOptions.theme.defaultTheme),
      'missing-theme',
    );
    assert.equal(await firstEditor.getAttribute('data-jsonforms-monaco-palette'), instance);
    await waitForMonacoSurface(secondEditor, light);

    await firstForm.evaluate((el) => el.removeAttribute('vuetify-options'));
    await waitForMonacoSurface(firstEditor, 'rgb(30, 30, 30)');
    assert.ok((await firstEditor.getAttribute('class')).includes('v-monaco-theme-dark'));
    assert.ok(
      !(await firstForm.locator('#vuetify-theme-stylesheet').textContent()).includes(
        'v-theme--charcoal',
      ),
    );
    await waitForMonacoSurface(secondEditor, light);
    assert.equal(
      (await firstEditor.locator('.view-lines').textContent()).replace(/\u00a0/g, ' '),
      contents,
    );
    await page.emulateMedia({ colorScheme: null });
  } else {
    const maximize = firstForm.getByRole('button', { name: 'Maximize code editor' });
    await maximize.click();
    await firstForm.getByRole('button', { name: 'Restore code editor' }).waitFor();
    await firstInput.press('Escape');
    await maximize.waitFor();
    await waitForMonacoSurface(firstEditor, dark);
    await testSharedMonacoColorScheme(page, firstForm, firstEditor, firstInput, light, dark);
    await waitForMonacoSurface(secondEditor, light);
  }
  await firstForm.evaluate((el) => el.remove());
  await waitForMonacoSurface(secondEditor, light);
  await second.evaluate((el) => el.remove());
}

async function testSharedMonacoColorScheme(page, form, editor, input, light, dark) {
  const root = form.locator('.jsonforms-monaco-editor').first();
  const uri = await editor.getAttribute('data-uri');
  const setScheme = (scheme) =>
    root.evaluate((el, value) => (el.style.colorScheme = value), scheme);
  await input.focus();
  try {
    await page.emulateMedia({ colorScheme: 'light' });
    await setScheme('light dark');
    await waitForMonacoSurface(editor, light);
    await page.emulateMedia({ colorScheme: 'dark' });
    await waitForMonacoSurface(editor, dark);
    await page.emulateMedia({ colorScheme: 'light' });
    await waitForMonacoSurface(editor, light);
    await setScheme('dark light');
    await waitForMonacoSurface(editor, light);
    await setScheme('only dark');
    await waitForMonacoSurface(editor, dark);
    assert.equal(await editor.getAttribute('data-uri'), uri);
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el));
  } finally {
    await setScheme('');
    await page.emulateMedia({ colorScheme: null });
  }
}

export async function testVuetifyPaletteLifecycle(page, tag) {
  await page.evaluate(() => {
    const original = window.matchMedia;
    const listeners = new Set();
    window.matchMedia = (query) => {
      const media = original.call(window, query);
      if (query !== '(prefers-color-scheme: dark)') return media;
      const add = media.addEventListener.bind(media);
      const remove = media.removeEventListener.bind(media);
      media.addEventListener = (type, listener, options) => {
        if (type === 'change') listeners.add(listener);
        return add(type, listener, options);
      };
      media.removeEventListener = (type, listener, options) => {
        if (type === 'change') listeners.delete(listener);
        return remove(type, listener, options);
      };
      return media;
    };
    window.paletteListenerProbe = {
      listeners,
      restore() {
        window.matchMedia = original;
        delete window.paletteListenerProbe;
      },
    };
  });
  let form;
  try {
    form = await mountTemplateForm(page, tag, {
      mode: 'light',
      schema: { type: 'object', properties: { title: { type: 'string' } } },
      uischema: { type: 'Control', scope: '#/properties/title' },
      data: { title: 'Keep this value' },
    });
    await form.getByRole('textbox', { name: 'Title' }).waitFor();
    const countListeners = () => page.evaluate(() => window.paletteListenerProbe.listeners.size);
    const mounted = await countListeners();
    assert.ok(mounted > 0);
    const element = await form.elementHandle();
    try {
      for (const brightness of [241, 223, 206, 188]) {
        const channel = brightness.toString(16);
        await element.evaluate(
          (el, surface) => {
            el.vuetifyOptions = {
              theme: {
                defaultTheme: 'probe',
                themes: { probe: { dark: false, colors: { surface } } },
              },
            };
          },
          `#${channel.repeat(3)}`,
        );
        await page.waitForFunction(
          ([host, color]) => {
            const themed = host.shadowRoot.querySelector('.v-theme--probe');
            return (
              themed &&
              getComputedStyle(themed).getPropertyValue('--v-theme-surface').replace(/\s/g, '') ===
                color
            );
          },
          [element, `${brightness},${brightness},${brightness}`],
        );
        assert.equal(await countListeners(), mounted);
      }
    } finally {
      await element.dispose();
    }
    assert.equal(
      await form.getByRole('textbox', { name: 'Title' }).inputValue(),
      'Keep this value',
    );
    await form.evaluate((el) => el.remove());
    form = undefined;
    await page.waitForFunction(() => window.paletteListenerProbe.listeners.size === 0);
  } finally {
    if (form) await form.evaluate((el) => el.remove());
    await page.evaluate(() => window.paletteListenerProbe.restore());
  }
}

export async function testVuetifyMonacoGlobalPalette(page, tag) {
  const name = 'custom_theme';
  const palette = (surface) => ({
    theme: { defaultTheme: name, themes: { [name]: { dark: false, colors: { surface } } } },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: { type: 'string' },
    uischema: {
      type: 'Control',
      scope: '#',
      options: { format: 'code', vuetify: { 'v-monaco-editor': { useGlobalTheme: true } } },
    },
    data: 'Keep this editor model',
    mode: 'light',
    vuetifyOptions: palette('#123a56'),
  });
  try {
    const editor = form.locator('.monaco-editor');
    const input = editor.locator('textarea.inputarea');
    await waitForMonacoSurface(editor, 'rgb(18, 58, 86)');
    assert.equal(await editor.getAttribute('data-jsonforms-monaco-palette'), null);
    const uri = await editor.getAttribute('data-uri');
    await input.focus();
    await form.evaluate((el, options) => (el.vuetifyOptions = options), palette('#264664'));
    await waitForMonacoSurface(editor, 'rgb(38, 70, 100)');
    assert.equal(await editor.getAttribute('data-uri'), uri);
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el));
    assert.equal(
      (await editor.locator('.view-lines').textContent()).replace(/\u00a0/g, ' '),
      'Keep this editor model',
    );
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMonacoLanguages(page, tag) {
  const contents = 'const answer = 42;';
  const data = { email: 'bad address', code: contents, settings: { syntax: 'javascript' } };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        code: { type: 'string' },
        settings: { type: 'object', properties: { syntax: { type: 'string' } } },
      },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/email', options: { format: 'code' } },
        {
          type: 'Control',
          scope: '#/properties/code',
          options: { format: 'code', language: 'typescript', ':language': 'settings.syntax' },
        },
      ],
    },
    data,
  });
  const editors = form.locator('.monaco-editor');
  const email = editors.nth(0);
  const code = editors.nth(1);
  const waitForLanguage = async (editor, language) => {
    await page.waitForFunction(
      ([element, id]) => element.parentElement?.getAttribute('data-mode-id') === id,
      [await editor.elementHandle(), language],
    );
  };
  await waitForLanguage(email, 'plaintext');
  await waitForLanguage(code, 'javascript');
  const uri = await code.getAttribute('data-uri');
  assert.ok(uri);
  assert.notEqual(await email.getAttribute('data-uri'), uri);
  assert.ok(
    (await form.evaluate((el) => el.latestErrors)).some(
      (error) => error.instancePath === '/email' && error.keyword === 'format',
    ),
  );

  const input = code.locator('textarea.inputarea');
  await input.focus();
  for (const [syntax, expected] of [
    [undefined, 'typescript'],
    ['unregistered-editor-language', 'plaintext'],
    ['javascript', 'javascript'],
  ]) {
    await form.evaluate((el, next) => (el.data = next), { ...data, settings: { syntax } });
    await waitForLanguage(code, expected);
    assert.equal(await code.getAttribute('data-uri'), uri);
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el));
    assert.equal(
      (await code.locator('.view-lines').textContent()).replace(/\u00a0/g, ' '),
      contents,
    );
  }

  await replaceJson(page, email, 'valid@example.org');
  await page.waitForFunction(
    (name) =>
      [...document.querySelectorAll(name)].at(-1)?.latestData?.email === 'valid@example.org',
    tag,
  );
  assert.equal((await form.evaluate((el) => el.latestErrors)).length, 0);
  await form.evaluate((el) => el.remove());
}

export async function testMonacoSizing(page, tag) {
  const options = { lineHeight: 24, padding: { top: 4, bottom: 6 } };
  const data = { dynamic: 'first line', fixed: '{"enabled":true}' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { dynamic: { type: 'string' }, fixed: { type: 'string' } },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/dynamic',
          options: {
            format: 'code',
            vuetify: { 'v-monaco-editor': { counter: 20, persistentCounter: true } },
            monaco: { autoGrow: true, minRows: 3, maxRows: 6, options },
          },
        },
        {
          type: 'Control',
          scope: '#/properties/fixed',
          options: {
            format: 'code',
            language: 'json',
            vuetify: { 'v-monaco-editor': { rows: 10 } },
            monaco: {
              rows: 2,
              minRows: 3,
              options,
              initActions: ['editor.action.formatDocument'],
            },
          },
        },
      ],
    },
    data,
  });
  const dynamic = form.locator('.monaco-editor').nth(0);
  const fixed = form.locator('.monaco-editor').nth(1);
  const height = (element) => element.getBoundingClientRect().height;
  const waitForRows = async (editor, rows, lineHeight = 24) => {
    await page.waitForFunction(
      ([element, expected]) => Math.abs(element.getBoundingClientRect().height - expected) <= 2,
      [await editor.elementHandle(), rows * lineHeight + 10],
    );
  };
  await waitForRows(dynamic, 3);
  await waitForRows(fixed, 2);
  const checkCounter = async (text, overLimit) => {
    if (!tag.endsWith('vuetify')) return;
    const counter = form.locator('.v-counter').filter({ hasText: `${text.length} / 20` });
    await counter.waitFor();
    assert.equal(await counter.evaluate((el) => el.classList.contains('text-error')), overLimit);
  };
  await checkCounter(data.dynamic, false);
  await page.waitForFunction(
    (name) =>
      [...document.querySelectorAll(name)].at(-1)?.latestData?.fixed?.includes('"enabled": true'),
    tag,
  );
  const fixedHeight = await fixed.evaluate(height);
  const lines = Array.from({ length: 10 }, (_, index) => `line ${index + 1}`).join('\n');
  await replaceJson(page, dynamic, lines);
  await waitForRows(dynamic, 6);
  await checkCounter(lines, true);
  assert.equal(await fixed.evaluate(height), fixedHeight);
  await replaceJson(page, dynamic, 'one short line');
  await waitForRows(dynamic, 3);
  await checkCounter('one short line', false);
  assert.equal(await fixed.evaluate(height), fixedHeight);

  const maximize = form.getByRole('button', { name: 'Maximize code editor' }).first();
  await maximize.click();
  await form.getByRole('button', { name: 'Restore code editor' }).waitFor();
  await dynamic.locator('textarea.inputarea').press('Escape');
  await maximize.waitFor();
  await waitForRows(dynamic, 3);

  const modelUri = await dynamic.getAttribute('data-uri');
  await form.evaluate((el) => {
    const updated = JSON.parse(JSON.stringify(el.uischema));
    updated.elements[0].options.monaco.options.lineHeight = 30;
    el.uischema = updated;
  });
  await waitForRows(dynamic, 3, 30);
  assert.equal(await dynamic.getAttribute('data-uri'), modelUri);
  await form.evaluate((el) => el.remove());
}

export async function testMonacoFullscreen(page, tag) {
  const vuetify = tag.endsWith('vuetify');
  const initial = { source: { saved: true }, other: 'plaintext' };
  const form = await mountTemplateForm(page, tag, {
    schema: {
      type: 'object',
      properties: { source: { type: 'object' }, other: { type: 'string' } },
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Control',
          scope: '#/properties/source',
          label: 'Source configuration',
          options: { format: 'code', language: 'json', convertJson: true },
        },
        {
          type: 'Control',
          scope: '#/properties/other',
          label: false,
          options: { format: 'code', language: 'plaintext' },
        },
      ],
    },
    translations: {
      bg: {
        'editor.ariaLabel': 'Редактор на код',
        'editor.maximize': 'Разгъване на редактора',
        'editor.restore': 'Възстановяване на редактора',
      },
    },
    data: initial,
  });
  const editor = form.locator('.monaco-editor').first();
  const input = form.getByRole('textbox', { name: 'Source configuration', exact: true });
  await input.waitFor();
  await form.getByRole('textbox', { name: 'Code editor', exact: true }).waitFor();
  await form.evaluate((el) => {
    el.locale = 'bg';
  });
  await form.getByRole('textbox', { name: 'Редактор на код', exact: true }).waitFor();

  const instance = await editor.getAttribute('data-jsonforms-monaco-palette');
  assert.ok(instance);
  const invalidDraft = '{"saved":';
  await replaceJson(page, editor, invalidDraft);
  const lines = editor.locator('.view-lines');
  await lines.getByText(invalidDraft, { exact: true }).waitFor();
  const expand = form.getByRole('button', { name: 'Разгъване на редактора' }).first();
  const restore = form.getByRole('button', { name: 'Възстановяване на редактора' });
  await expand.click();
  await restore.waitFor();
  if (vuetify) await form.getByRole('dialog', { name: 'Source configuration' }).waitFor();
  await page.waitForFunction(
    (element) => element.getBoundingClientRect().height > innerHeight * 0.75,
    await editor.elementHandle(),
  );
  assert.equal(await form.locator('.monaco-editor').count(), 2);
  assert.equal(await editor.getAttribute('data-jsonforms-monaco-palette'), instance);
  assert.equal((await lines.textContent()).trim(), invalidDraft);
  await page.waitForFunction(
    (node) => node.getRootNode().activeElement === node,
    await input.elementHandle(),
  );

  await restore.press('Escape');
  await restore.waitFor({ state: 'hidden' });
  await expand.waitFor();
  await input.and(page.locator(':focus')).waitFor({ timeout: 3500 });
  assert.equal(await editor.getAttribute('data-jsonforms-monaco-palette'), instance);
  assert.equal((await lines.textContent()).trim(), invalidDraft);
  assert.deepEqual(await form.evaluate((el) => el.latestData), initial);
  await input.press('z');
  await lines.getByText(invalidDraft + 'z', { exact: true }).waitFor();
  await form.evaluate((el) => el.remove());
}

export async function testVuetifyMonacoUnavailable(page, tag, baseUrl) {
  if (!tag.endsWith('-vuetify')) return;
  let blocked = false;
  await page.route(/\/chunks\/VMonacoEditor-[^/]+\.js$/, async (route) => {
    blocked = true;
    await route.abort('failed');
  });
  await page.goto(baseUrl);
  await page.waitForFunction((name) => customElements.get(name), tag);
  const initial = { code: 'Retain this value' };
  const form = await mountTemplateForm(page, tag, {
    locale: 'bg',
    schema: { type: 'object', properties: { code: { type: 'string' } } },
    uischema: {
      type: 'Control',
      scope: '#/properties/code',
      options: { format: 'code', language: 'plaintext' },
    },
    data: initial,
    translations: { bg: { 'editor.loadError': 'Редакторът не е зареден' } },
  });
  const alert = form.getByRole('alert').and(form.locator('.v-alert'));
  await alert.filter({ hasText: 'Редакторът не е зареден' }).waitFor();
  assert.equal(blocked, true);
  assert.equal(await form.locator('.monaco-editor').count(), 0);
  assert.equal(await form.getByRole('button', { name: /maximize/i }).count(), 0);
  assert.deepEqual(await form.evaluate((el) => el.latestData), initial);
  await form.evaluate((el) => (el.locale = 'en'));
  await alert.filter({ hasText: 'Code editor could not be loaded.' }).waitFor();
  assert.deepEqual(await form.evaluate((el) => el.latestData), initial);
}
