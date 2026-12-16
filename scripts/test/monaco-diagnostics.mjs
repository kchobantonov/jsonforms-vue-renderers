import assert from 'node:assert/strict';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json' with { type: 'json' };
import codeEditorSchema from '@chobantonov/jsonforms-extended-spec/examples/code-editor/schema.json' with { type: 'json' };
import codeEditorData from '@chobantonov/jsonforms-extended-spec/examples/code-editor/data.json' with { type: 'json' };
import { replaceJson } from './mixed-json.mjs';
import { mountTemplateForm } from './template-composition.mjs';

export async function testMonacoDiagnostics(page, tag) {
  const data = { json: '{ bad ', css: 'a { unknown-property: auto; }', language: 'json' };
  const field = (key, label, options) => ({
    type: 'Control',
    scope: `#/properties/${key}`,
    label,
    options: { format: 'code', ...options },
  });
  const first = field('json', 'First editor', { language: 'json' });
  const second = field('json', 'Second editor', { ':language': 'language' });
  const css = field('css', 'CSS editor', { language: 'css' });
  const layout = (...elements) => ({ type: 'VerticalLayout', elements });
  const hostError = (message) => ({
    instancePath: '/json',
    schemaPath: '',
    keyword: 'server',
    params: {},
    message,
  });
  const form = await mountTemplateForm(page, tag, {
    data,
    schema: { type: 'object', properties: { json: { type: 'string' }, css: { type: 'string' } } },
    uischema: layout(first, second, css),
    additionalErrors: [hostError('Original server response')],
  });
  await form.locator('.squiggly-error').first().waitFor();
  await form.locator('.squiggly-warning').first().waitFor();
  const waitForErrors = (json, css, server) =>
    page.waitForFunction(
      ({ tag, json, css, server }) => {
        const host = [...document.querySelectorAll(tag)].at(-1);
        if (host?.latestValidity?.pending !== false) return false;
        const errors = host.latestErrors ?? [];
        const editorErrors = errors.filter((error) => error.keyword === 'editor.language');
        return (
          editorErrors.length === json + css &&
          editorErrors.filter((error) => error.instancePath === '/json').length === json &&
          editorErrors.filter((error) => error.instancePath === '/css').length === css &&
          errors
            .filter((error) => error.keyword === 'server')
            .map((error) => error.message)
            .join() === server
        );
      },
      { tag, json, css, server },
    );
  await waitForErrors(0, 0, 'Original server response');
  await form.evaluate((el) => {
    el.observedDiagnosticPending = false;
    el.addEventListener('validity-change', ({ detail }) => {
      const state = Array.isArray(detail) ? detail[0] : detail;
      if (state.pending && !state.valid) el.observedDiagnosticPending = true;
    });
    el.config = { jsonformsExtended: { propagateErrors: true } };
  });
  await waitForErrors(2, 0, 'Original server response');
  assert.equal(await form.evaluate((el) => el.observedDiagnosticPending), true);
  assert.equal(await form.evaluate((el) => el.latestValidity.pending), false);
  assert.deepEqual(
    await form.evaluate((el) =>
      el.latestValidity.additionalErrors.map(({ keyword }) => keyword).sort(),
    ),
    ['editor.language', 'editor.language', 'server'],
  );
  await form.evaluate((el, error) => {
    el.additionalErrors = [error];
  }, hostError('New server response'));
  await waitForErrors(2, 0, 'New server response');
  await form.evaluate(
    (el, uischema) => {
      el.uischema = uischema;
    },
    layout({ ...first, options: { ...first.options, propagateErrors: false } }, second, css),
  );
  await waitForErrors(1, 0, 'New server response');
  await form.evaluate(
    (el, data) => {
      el.data = data;
    },
    { ...data, language: 'plaintext' },
  );
  await waitForErrors(0, 0, 'New server response');
  assert.deepEqual(
    await form.evaluate((el) => el.latestValidity.additionalErrors.map(({ keyword }) => keyword)),
    ['server'],
  );
  await form.evaluate((el, data) => {
    el.data = data;
  }, data);
  await waitForErrors(1, 0, 'New server response');

  const cssEditor = form.locator('.monaco-editor').nth(2);
  const invalidCss = 'a { color: ; }';
  await replaceJson(page, cssEditor, invalidCss);
  await waitForErrors(1, 1, 'New server response');
  const waitForCss = (css) =>
    page.waitForFunction(
      ({ tag, css }) => [...document.querySelectorAll(tag)].at(-1)?.latestData?.css === css,
      { tag, css },
    );
  await waitForCss(invalidCss);
  await replaceJson(page, cssEditor, data.css);
  await waitForErrors(1, 0, 'New server response');
  await waitForCss(data.css);
  await form.evaluate((el, uischema) => {
    el.uischema = uischema;
  }, layout(css));
  await waitForErrors(0, 0, 'New server response');
  await waitForCss(data.css);
  assert.equal(await form.evaluate((el) => el.latestData.css), data.css);
  await form.evaluate((el) => el.remove());

  const typescript = await mountTemplateForm(page, tag, {
    schema: { type: 'object', properties: { source: { type: 'string' } } },
    uischema: field('source', 'TypeScript', { language: 'typescript', propagateErrors: true }),
    data: { source: 'const item: number = "text";' },
  });
  await page.waitForFunction((name) => {
    const errors = [...document.querySelectorAll(name)].at(-1)?.latestErrors ?? [];
    return errors.some(
      (error) =>
        error.keyword === 'editor.language' &&
        error.instancePath === '/source' &&
        error.params.language === 'typescript',
    );
  }, tag);
  await typescript.evaluate((el) => el.remove());
}

const embeddedJson = behavior.find(({ id }) => id === 'code-editor-json-string');

export async function testEmbeddedJsonCompletions(page, editor) {
  await editor
    .and(page.locator('[data-mode-id="json"], [data-mode-id="json"] .monaco-editor'))
    .waitFor();
  const inputArea = editor.locator('textarea.inputarea');
  await replaceJson(page, editor, '{}');
  await editor.locator('.view-lines').getByText('{}', { exact: true }).waitFor();
  await inputArea.press('End');
  await inputArea.press('ArrowLeft');
  await inputArea.press('Control+Space');
  const suggestions = editor.locator('.suggest-widget');
  for (const property of embeddedJson.expected.propertyCompletions) {
    await suggestions.getByRole('option', { name: new RegExp(`\\b${property}\\b`) }).waitFor();
  }
  await inputArea.press('Escape');
}

const unavailableContent = {
  type: 'string',
  contentMediaType: 'application/json',
  contentSchema: { $ref: 'https://example.test/missing.json' },
};

async function testMissingEmbeddedSchema(page, tag) {
  const form = await mountTemplateForm(page, tag, {
    schema: unavailableContent,
    uischema: { type: 'Control', scope: '#', options: { format: 'code' } },
    data: '{}',
  });
  try {
    const editor = form.locator(
      '[data-mode-id="json"] .monaco-editor, .monaco-editor[data-mode-id="json"]',
    );
    await editor.waitFor({ timeout: 5000 });
    await replaceJson(page, editor, '{ broken');
    await editor.locator('.squiggly-error').first().waitFor();
    await page.waitForFunction((name) => {
      const form = [...document.querySelectorAll(name)].at(-1);
      return form?.latestData === '{ broken' && form.latestErrors?.length === 0;
    }, tag);
  } finally {
    await form.evaluate((el) => el.remove());
  }
}

export async function testMonacoJsonString(page, tag) {
  await testMissingEmbeddedSchema(page, tag);
  const { input, expected } = embeddedJson;
  const key = input.scope.split('/').at(-1);
  const initial = codeEditorData[key];
  const code = { type: 'Control', scope: input.scope, options: { format: 'code' } };
  const permissive = structuredClone(codeEditorSchema);
  permissive.definitions.serverConfiguration.properties.port.maximum =
    input.siblingModelPortMaximum;
  const sibling = page.locator(tag).nth(await page.locator(tag).count());
  await mountTemplateForm(page, tag, {
    schema: permissive,
    uischema: code,
    data: { [key]: input.sourceEdits[0] },
  });
  const form = await mountTemplateForm(page, tag, {
    schema: {
      ...codeEditorSchema,
      properties: { ...codeEditorSchema.properties, unavailableContent },
    },
    uischema: code,
    data: { [key]: initial },
  });
  const editor = form.locator('.monaco-editor');
  for (const [index, source] of input.sourceEdits.entries()) {
    await replaceJson(page, editor, source);
    await page.waitForFunction(
      ({ tag, key, source }) =>
        [...document.querySelectorAll(tag)].at(-1)?.latestData?.[key] === source,
      { tag, key, source },
    );
    const marker = index === 0 ? '.squiggly-warning' : '.squiggly-error';
    await editor.locator(marker).first().waitFor();
    assert.deepEqual(await form.evaluate((el) => el.latestErrors), expected.outerSchemaErrors);
    assert.deepEqual(
      await form.evaluate((el) => el.latestValidity.additionalErrors),
      expected.additionalErrorsByDefault,
    );
  }
  await testEmbeddedJsonCompletions(page, editor);
  const siblingEditor = sibling.locator('.monaco-editor');
  await form.evaluate((el) => el.remove());
  await replaceJson(page, siblingEditor, '{"host":"localhost","port":90000}');
  const warning = siblingEditor.locator('.squiggly-warning').first();
  await warning.waitFor();
  await replaceJson(page, siblingEditor, input.sourceEdits[0]);
  await warning.waitFor({ state: 'detached' });
  await sibling.evaluate((el) => el.remove());

  const variants = await mountTemplateForm(page, tag, {
    schema: codeEditorSchema,
    uischema: {
      type: 'VerticalLayout',
      elements: input.optionsVariants.map((options) => ({ ...code, options })),
    },
    data: { [key]: input.sourceEdits[0] },
  });
  await variants.locator('[data-mode-id="plaintext"]').waitFor();
  await variants.locator('input[type="file"]').waitFor({ state: 'attached' });
  assert.equal(await variants.locator('.monaco-editor').count(), 1);
  const ordinary = variants.getByRole('textbox').and(variants.locator('input'));
  assert.equal(await ordinary.inputValue(), input.sourceEdits[0]);
  await variants.evaluate((el) => el.remove());
}
